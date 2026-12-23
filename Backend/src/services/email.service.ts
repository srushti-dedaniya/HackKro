import { Resend } from "resend";
import mongoose from "mongoose";
import { ENV } from "../config/env";
import {
  EmailNotificationEventType,
  EmailNotificationLog,
  EmailRelatedEntityType,
  EmailTemplateKey,
} from "../models/email-notification-log.model";
import { Participant, IEmailPreferences } from "../models/participant.model";
import { Team } from "../models/team.model";
import { RenderedEmailContent } from "./email-templates.service";

export type PreferenceCategory = keyof IEmailPreferences;

export interface EmailRecipientTarget {
  userId?: mongoose.Types.ObjectId | string;
  email: string;
  name?: string;
  role?: string;
  emailPreferences?: Partial<IEmailPreferences>;
}

export interface SendEmailDispatchOptions {
  eventType: EmailNotificationEventType;
  relatedEntityType: EmailRelatedEntityType;
  relatedEntityId: string;
  preferenceCategory?: PreferenceCategory;
  dedupeScope?: string;
  recipients: EmailRecipientTarget[];
  buildContent: (recipient: EmailRecipientTarget) => RenderedEmailContent;
  metadata?: Record<string, any>;
}

export type ResendSendFunction = (payload: {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text?: string;
}) => Promise<{ data: { id: string } | null; error: { message?: string; statusCode?: number } | null }>;

interface EmailRuntimeOverrides {
  resendSendOverride: ResendSendFunction | null;
  apiKeyOverride?: string;
  enabledOverride?: boolean;
  fromOverride?: string;
}

const runtimeOverrides: EmailRuntimeOverrides = {
  resendSendOverride: null,
};

const pendingEmailTasks = new Set<Promise<void>>();

function generateNotificationId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `EML-${Date.now()}-${rand}`;
}

export function sanitizeEmailErrorMessage(raw: unknown): string {
  let msg =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
      ? raw
      : JSON.stringify(raw || "Unknown error");

  if (ENV.RESEND_API_KEY) {
    msg = msg.split(ENV.RESEND_API_KEY).join("[REDACTED_KEY]");
  }
  if (runtimeOverrides.apiKeyOverride) {
    msg = msg.split(runtimeOverrides.apiKeyOverride).join("[REDACTED_KEY]");
  }
  // Redact any Resend token or Bearer credential shapes
  msg = msg.replace(/re_[A-Za-z0-9_-]{8,}/g, "re_[REDACTED]");
  msg = msg.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]");
  return msg.slice(0, 500);
}

export function getEffectiveEmailConfig() {
  const apiKey =
    runtimeOverrides.apiKeyOverride !== undefined
      ? runtimeOverrides.apiKeyOverride
      : ENV.RESEND_API_KEY;
  const enabled =
    runtimeOverrides.enabledOverride !== undefined
      ? runtimeOverrides.enabledOverride
      : ENV.EMAIL_NOTIFICATIONS_ENABLED;
  const from =
    runtimeOverrides.fromOverride !== undefined
      ? runtimeOverrides.fromOverride
      : ENV.EMAIL_FROM;

  return {
    apiKey: apiKey.trim(),
    configured: Boolean(apiKey.trim()),
    enabled,
    from,
  };
}

export function setEmailTestOverrides(overrides: Partial<EmailRuntimeOverrides> | null) {
  if (!overrides) {
    runtimeOverrides.resendSendOverride = null;
    delete runtimeOverrides.apiKeyOverride;
    delete runtimeOverrides.enabledOverride;
    delete runtimeOverrides.fromOverride;
    return;
  }
  if ("resendSendOverride" in overrides) {
    runtimeOverrides.resendSendOverride = overrides.resendSendOverride ?? null;
  }
  if ("apiKeyOverride" in overrides) {
    runtimeOverrides.apiKeyOverride = overrides.apiKeyOverride;
  }
  if ("enabledOverride" in overrides) {
    runtimeOverrides.enabledOverride = overrides.enabledOverride;
  }
  if ("fromOverride" in overrides) {
    runtimeOverrides.fromOverride = overrides.fromOverride;
  }
}

export async function flushPendingEmailTasks(): Promise<void> {
  while (pendingEmailTasks.size > 0) {
    await Promise.all(Array.from(pendingEmailTasks));
  }
}

async function sendViaResendProvider(
  apiKey: string,
  payload: {
    from: string;
    to: string[];
    subject: string;
    html: string;
    text?: string;
  }
): Promise<{ id?: string; error?: string }> {
  if (runtimeOverrides.resendSendOverride) {
    const res = await runtimeOverrides.resendSendOverride(payload);
    if (res.error) {
      return {
        error: sanitizeEmailErrorMessage(
          res.error.message || `Resend API error (${res.error.statusCode || "unknown"})`
        ),
      };
    }
    return { id: res.data?.id || "" };
  }

  const resend = new Resend(apiKey);
  const res = await resend.emails.send(payload);
  if (res.error) {
    return {
      error: sanitizeEmailErrorMessage(res.error.message || "Resend provider rejected email"),
    };
  }
  return { id: res.data?.id || "" };
}

function scheduleAsyncWork(fn: () => Promise<void>) {
  const promise = new Promise<void>((resolve) => {
    setImmediate(async () => {
      try {
        await fn();
      } catch (err) {
        console.error(
          "⚠️ Email worker unexpected failure:",
          sanitizeEmailErrorMessage(err)
        );
      } finally {
        resolve();
      }
    });
  });

  pendingEmailTasks.add(promise);
  promise.finally(() => pendingEmailTasks.delete(promise));
}

/**
 * Safely dispatches transactional emails without blocking or rolling back the calling API request.
 * Handles deduplication, recipient preferences, Resend API key checks, dev logging, and DB tracking.
 */
export function dispatchEmailNotifications(options: SendEmailDispatchOptions): void {
  scheduleAsyncWork(async () => {
    await processEmailNotificationDispatch(options);
  });
}

export async function processEmailNotificationDispatch(
  options: SendEmailDispatchOptions
): Promise<{ queued: number; sent: number; skipped: number; failed: number }> {
  const config = getEffectiveEmailConfig();
  const seenEmails = new Set<string>();
  const normalizedRecipients: EmailRecipientTarget[] = [];

  for (const r of options.recipients) {
    const email = String(r.email || "").toLowerCase().trim();
    if (!email || !email.includes("@") || seenEmails.has(email)) continue;
    seenEmails.add(email);
    normalizedRecipients.push({ ...r, email });
  }

  if (normalizedRecipients.length === 0) {
    return { queued: 0, sent: 0, skipped: 0, failed: 0 };
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let queued = 0;

  for (const recipient of normalizedRecipients) {
    const rendered = options.buildContent(recipient);
    const scope = options.dedupeScope || "default";
    const dedupeKey = `${options.eventType}:${options.relatedEntityId}:${scope}:${recipient.email}`;

    // Duplicate prevention: do not send twice for the exact same event+scope+recipient unless previous failed
    const existingLog = await EmailNotificationLog.findOne({
      dedupeKey,
      status: { $in: ["Pending", "Sent", "Skipped"] },
    }).lean();

    if (existingLog) {
      continue;
    }

    queued++;

    // Check per-user notification preference if applicable
    if (
      options.preferenceCategory &&
      recipient.emailPreferences &&
      recipient.emailPreferences[options.preferenceCategory] === false
    ) {
      await EmailNotificationLog.create({
        notificationId: generateNotificationId(),
        eventType: options.eventType,
        templateName: rendered.templateName as EmailTemplateKey,
        recipientUserId: recipient.userId && mongoose.Types.ObjectId.isValid(String(recipient.userId))
          ? new mongoose.Types.ObjectId(String(recipient.userId))
          : undefined,
        recipientEmail: recipient.email,
        recipientName: recipient.name || "HackKro User",
        recipientRole: recipient.role || "participant",
        relatedEntityType: options.relatedEntityType,
        relatedEntityId: options.relatedEntityId,
        dedupeKey,
        subject: rendered.subject,
        status: "Skipped",
        statusReason: `Recipient opted out of '${options.preferenceCategory}' email notifications`,
        metadata: {
          ...(options.metadata || {}),
          templateName: rendered.templateName,
        },
      });
      skipped++;
      continue;
    }

    if (!config.enabled) {
      console.info(
        `[Email Dev Preview] Skipped (EMAIL_NOTIFICATIONS_ENABLED=false) | template=${rendered.templateName} | to=${recipient.email} | subject="${rendered.subject}"`
      );
      await EmailNotificationLog.create({
        notificationId: generateNotificationId(),
        eventType: options.eventType,
        templateName: rendered.templateName as EmailTemplateKey,
        recipientUserId: recipient.userId && mongoose.Types.ObjectId.isValid(String(recipient.userId))
          ? new mongoose.Types.ObjectId(String(recipient.userId))
          : undefined,
        recipientEmail: recipient.email,
        recipientName: recipient.name || "HackKro User",
        recipientRole: recipient.role || "participant",
        relatedEntityType: options.relatedEntityType,
        relatedEntityId: options.relatedEntityId,
        dedupeKey,
        subject: rendered.subject,
        status: "Skipped",
        statusReason: "Email notifications are disabled via EMAIL_NOTIFICATIONS_ENABLED=false",
        metadata: {
          ...(options.metadata || {}),
          templateName: rendered.templateName,
        },
      });
      skipped++;
      continue;
    }

    if (!config.configured) {
      console.info(
        `[Email Dev Preview] Not Configured (RESEND_API_KEY blank) | template=${rendered.templateName} | to=${recipient.email} | subject="${rendered.subject}"`
      );
      await EmailNotificationLog.create({
        notificationId: generateNotificationId(),
        eventType: options.eventType,
        templateName: rendered.templateName as EmailTemplateKey,
        recipientUserId: recipient.userId && mongoose.Types.ObjectId.isValid(String(recipient.userId))
          ? new mongoose.Types.ObjectId(String(recipient.userId))
          : undefined,
        recipientEmail: recipient.email,
        recipientName: recipient.name || "HackKro User",
        recipientRole: recipient.role || "participant",
        relatedEntityType: options.relatedEntityType,
        relatedEntityId: options.relatedEntityId,
        dedupeKey,
        subject: rendered.subject,
        status: "Skipped",
        statusReason: "Not Configured: RESEND_API_KEY is blank",
        metadata: {
          ...(options.metadata || {}),
          templateName: rendered.templateName,
          from: config.from,
        },
      });
      skipped++;
      continue;
    }

    const logDoc = await EmailNotificationLog.create({
      notificationId: generateNotificationId(),
      eventType: options.eventType,
      templateName: rendered.templateName as EmailTemplateKey,
      recipientUserId: recipient.userId && mongoose.Types.ObjectId.isValid(String(recipient.userId))
        ? new mongoose.Types.ObjectId(String(recipient.userId))
        : undefined,
      recipientEmail: recipient.email,
      recipientName: recipient.name || "HackKro User",
      recipientRole: recipient.role || "participant",
      relatedEntityType: options.relatedEntityType,
      relatedEntityId: options.relatedEntityId,
      dedupeKey,
      subject: rendered.subject,
      status: "Pending",
      statusReason: "Queued for Resend delivery",
      metadata: {
        ...(options.metadata || {}),
        templateName: rendered.templateName,
        from: config.from,
      },
    });

    try {
      const result = await sendViaResendProvider(config.apiKey, {
        from: config.from,
        to: [recipient.email],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      if (result.error) {
        logDoc.status = "Failed";
        logDoc.statusReason = "Resend provider rejected delivery";
        logDoc.errorDetails = sanitizeEmailErrorMessage(result.error);
        await logDoc.save();
        failed++;
      } else {
        logDoc.status = "Sent";
        logDoc.statusReason = "Delivered via Resend API";
        logDoc.resendEmailId = result.id || "";
        logDoc.sentAt = new Date();
        await logDoc.save();
        sent++;
      }
    } catch (err) {
      logDoc.status = "Failed";
      logDoc.statusReason = "Exception during Resend API request";
      logDoc.errorDetails = sanitizeEmailErrorMessage(err);
      await logDoc.save();
      failed++;
    }
  }

  return { queued, sent, skipped, failed };
}

// ============================================================================
// DATABASE RECIPIENT RESOLVERS (Never hardcoded, respects real DB users)
// ============================================================================

export async function resolveRecipientsFromTeams(
  teamIds: (mongoose.Types.ObjectId | string)[]
): Promise<{
  recipients: EmailRecipientTarget[];
  teamNames: string[];
}> {
  const validIds = teamIds
    .map((id) => String(id))
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  if (validIds.length === 0) {
    return { recipients: [], teamNames: [] };
  }

  const teams = await Team.find({ _id: { $in: validIds } }).lean();
  const userIdStrings = new Set<string>();
  const emailsFallback = new Map<string, { name: string }>();
  const teamNames: string[] = [];

  for (const t of teams) {
    teamNames.push(t.name);
    if (t.leaderId) userIdStrings.add(t.leaderId.toString());
    for (const m of t.members || []) {
      if (m.participantId) {
        userIdStrings.add(m.participantId.toString());
      } else if (m.email) {
        emailsFallback.set(m.email.toLowerCase().trim(), { name: m.name });
      }
    }
  }

  const userIds = Array.from(userIdStrings)
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const users = await Participant.find(
    {
      $or: [
        ...(userIds.length > 0 ? [{ _id: { $in: userIds } }] : []),
        ...(emailsFallback.size > 0
          ? [{ email: { $in: Array.from(emailsFallback.keys()) } }]
          : []),
      ],
    },
    "fullName email role emailPreferences"
  ).lean();

  const recipients: EmailRecipientTarget[] = [];
  const seenEmails = new Set<string>();

  for (const u of users) {
    const email = u.email.toLowerCase().trim();
    seenEmails.add(email);
    recipients.push({
      userId: u._id.toString(),
      email,
      name: u.fullName,
      role: u.role,
      emailPreferences: u.emailPreferences,
    });
  }

  // Fallback for team member entries without linked Participant doc yet
  for (const [email, info] of emailsFallback.entries()) {
    if (!seenEmails.has(email)) {
      recipients.push({
        email,
        name: info.name,
        role: "participant",
      });
    }
  }

  return { recipients, teamNames };
}

export async function resolveRecipientsByUserIds(
  userIds: (mongoose.Types.ObjectId | string)[]
): Promise<EmailRecipientTarget[]> {
  const validIds = Array.from(
    new Set(userIds.map((id) => String(id)).filter((id) => mongoose.Types.ObjectId.isValid(id)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  if (validIds.length === 0) return [];

  const users = await Participant.find(
    { _id: { $in: validIds } },
    "fullName email role emailPreferences"
  ).lean();

  return users.map((u) => ({
    userId: u._id.toString(),
    email: u.email.toLowerCase().trim(),
    name: u.fullName,
    role: u.role,
    emailPreferences: u.emailPreferences,
  }));
}

export async function resolveRecipientsByAudience(
  audience: "all" | "participant" | "mentor" | "judge" | "placement_officer"
): Promise<EmailRecipientTarget[]> {
  const query =
    audience === "all"
      ? { role: { $in: ["participant", "mentor", "judge", "placement_officer"] } }
      : { role: audience };

  const users = await Participant.find(
    query,
    "fullName email role emailPreferences"
  ).lean();

  return users.map((u) => ({
    userId: u._id.toString(),
    email: u.email.toLowerCase().trim(),
    name: u.fullName,
    role: u.role,
    emailPreferences: u.emailPreferences,
  }));
}
