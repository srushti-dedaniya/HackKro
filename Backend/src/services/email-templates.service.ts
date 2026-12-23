import { EmailTemplateKey } from "../models/email-notification-log.model";
import { ENV } from "../config/env";

const HACKKRO_LOGO_URL =
  "https://res.cloudinary.com/payb7fsq/image/upload/v1791981789/Hack_Kro_Logo.png";

export interface RenderedEmailContent {
  templateName: EmailTemplateKey;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) {
    const base = ENV.FRONTEND_URL.replace(/\/+$/, "");
    return `${base}${trimmed}`;
  }
  return "";
}

function renderDetailRow(label: string, value?: string): string {
  if (!value || !value.trim()) return "";
  return `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;width:36%;vertical-align:top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:500;vertical-align:top;word-break:break-word;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function renderLayout(params: {
  badgeLabel: string;
  badgeColor: "blue" | "amber" | "red" | "emerald" | "indigo";
  heading: string;
  recipientName?: string;
  intro: string;
  detailsHtml?: string;
  highlightBoxTitle?: string;
  highlightBoxBody?: string;
  secondaryLinkLabel?: string;
  secondaryLinkUrl?: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  const badgeStyles: Record<string, string> = {
    blue: "background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;",
    amber: "background:#fffbeb;color:#b45309;border:1px solid #fde68a;",
    red: "background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;",
    emerald: "background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;",
    indigo: "background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;",
  };

  const resolvedCta = safeHref(params.ctaUrl) || `${ENV.FRONTEND_URL}/login`;
  const resolvedSecondary = safeHref(params.secondaryLinkUrl);
  const greetingName = params.recipientName?.trim() || "there";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,0.06);">
          <!-- Header -->
          <tr>
            <td style="padding:20px 24px;border-bottom:1px solid #e2e8f0;background-color:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${HACKKRO_LOGO_URL}" alt="HackKro" height="32" style="display:inline-block;height:32px;width:auto;vertical-align:middle;" />
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.02em;${badgeStyles[params.badgeColor]}">
                      ${escapeHtml(params.badgeLabel)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 24px 20px 24px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.35;font-weight:800;color:#0f172a;">
                ${escapeHtml(params.heading)}
              </h1>
              <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">
                Hi ${escapeHtml(greetingName)},
              </p>
              <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#475569;">
                ${escapeHtml(params.intro)}
              </p>

              ${
                params.detailsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:20px;background-color:#f8fafc;">
                      ${params.detailsHtml}
                    </table>`
                  : ""
              }

              ${
                params.highlightBoxBody
                  ? `<div style="margin:0 0 20px 0;padding:14px 16px;border-radius:12px;background-color:#eff6ff;border:1px solid #dbeafe;">
                      ${
                        params.highlightBoxTitle
                          ? `<div style="font-size:12px;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px;">
                              ${escapeHtml(params.highlightBoxTitle)}
                            </div>`
                          : ""
                      }
                      <div style="font-size:13px;line-height:1.6;color:#1e293b;white-space:pre-line;">
                        ${escapeHtml(params.highlightBoxBody)}
                      </div>
                    </div>`
                  : ""
              }

              ${
                resolvedSecondary && params.secondaryLinkLabel
                  ? `<p style="margin:0 0 20px 0;font-size:13px;color:#475569;">
                      <strong>Resource / Link:</strong>
                      <a href="${escapeHtml(resolvedSecondary)}" style="color:#2563eb;text-decoration:underline;word-break:break-all;">
                        ${escapeHtml(params.secondaryLinkLabel)}
                      </a>
                    </p>`
                  : ""
              }

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 8px 0;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#2563eb;">
                    <a href="${escapeHtml(resolvedCta)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
                      ${escapeHtml(params.ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 24px;border-top:1px solid #e2e8f0;background-color:#f8fafc;">
              <p style="margin:0 0 6px 0;font-size:12px;color:#64748b;line-height:1.5;">
                You received this notification because of your active role or team membership on HackKro.
              </p>
              <p style="margin:0;font-size:11px;color:#94a3b8;">
                &copy; ${new Date().getFullYear()} HackKro Platform &bull;
                <a href="${escapeHtml(ENV.FRONTEND_URL)}/participant/profile" style="color:#64748b;text-decoration:underline;">Notification Preferences</a>
                &bull;
                <a href="${escapeHtml(ENV.FRONTEND_URL)}/organizations" style="color:#64748b;text-decoration:underline;">Organizations</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ============================================================================
// 1. NEW SESSION ASSIGNED
// ============================================================================
export interface SessionEmailData {
  recipientName?: string;
  sessionTitle: string;
  sessionDescription?: string;
  mentorName: string;
  assignedTarget: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  meetingLink?: string;
  instructions?: string;
  dashboardUrl?: string;
  badgeText?: string;
}

export function renderNewSessionAssignedTemplate(
  data: SessionEmailData
): RenderedEmailContent {
  const ctaUrl = data.dashboardUrl || "/participant/dashboard";
  const detailsHtml = [
    renderDetailRow("Session Title", data.sessionTitle),
    renderDetailRow("Mentor", data.mentorName),
    renderDetailRow("Assigned To", data.assignedTarget),
    renderDetailRow("Date", data.sessionDate),
    renderDetailRow("Time", `${data.startTime} - ${data.endTime}`),
  ].join("");

  const subject = `New Session Assigned: ${data.sessionTitle} (${data.sessionDate})`;
  const html = renderLayout({
    badgeLabel: data.badgeText || "New Session Assigned",
    badgeColor: "blue",
    heading: data.sessionTitle,
    recipientName: data.recipientName,
    intro: `A mentoring session has been scheduled with ${data.mentorName}. Review the session schedule and join details below.`,
    detailsHtml,
    highlightBoxTitle: data.instructions ? "Instructions & Agenda" : "Session Description",
    highlightBoxBody:
      [data.sessionDescription, data.instructions].filter(Boolean).join("\n\n") ||
      "Please join on time and bring your latest milestone progress.",
    secondaryLinkLabel: data.meetingLink ? `Join Meeting (${data.meetingLink})` : undefined,
    secondaryLinkUrl: data.meetingLink,
    ctaLabel: "View Session",
    ctaUrl,
  });

  const text = `New Session Assigned: ${data.sessionTitle}\nMentor: ${data.mentorName}\nAssigned To: ${data.assignedTarget}\nDate: ${data.sessionDate} (${data.startTime} - ${data.endTime})\nMeeting Link: ${data.meetingLink || "Check dashboard"}\nDashboard: ${safeHref(ctaUrl)}`;

  return { templateName: "NEW_SESSION_ASSIGNED", subject, html, text };
}

// ============================================================================
// 2. SESSION RESCHEDULED (also supports schedule/detail updates & reminders)
// ============================================================================
export interface SessionRescheduledEmailData extends SessionEmailData {
  previousDateTime?: string;
  isReminder?: boolean;
  isGeneralUpdate?: boolean;
}

export function renderSessionRescheduledTemplate(
  data: SessionRescheduledEmailData
): RenderedEmailContent {
  const ctaUrl = data.dashboardUrl || "/participant/dashboard";
  const badgeLabel = data.isReminder
    ? "Session Reminder"
    : data.isGeneralUpdate
    ? "Session Updated"
    : "Session Rescheduled";

  const subject = data.isReminder
    ? `Reminder: Upcoming Session "${data.sessionTitle}" on ${data.sessionDate}`
    : data.isGeneralUpdate
    ? `Session Details Updated: ${data.sessionTitle}`
    : `Session Rescheduled: ${data.sessionTitle} (${data.sessionDate})`;

  const intro = data.isReminder
    ? `This is a friendly reminder for your upcoming mentoring session with ${data.mentorName}.`
    : data.isGeneralUpdate
    ? `${data.mentorName} updated details for the upcoming mentoring session.`
    : `Your mentoring session with ${data.mentorName} has been rescheduled. Please note the updated date and time below.`;

  const detailsHtml = [
    renderDetailRow("Session Title", data.sessionTitle),
    renderDetailRow("Mentor", data.mentorName),
    renderDetailRow("Assigned To", data.assignedTarget),
    data.previousDateTime
      ? renderDetailRow("Previous Schedule", data.previousDateTime)
      : "",
    renderDetailRow("Updated Date", data.sessionDate),
    renderDetailRow("Time", `${data.startTime} - ${data.endTime}`),
  ].join("");

  const html = renderLayout({
    badgeLabel,
    badgeColor: data.isReminder ? "indigo" : "amber",
    heading: data.sessionTitle,
    recipientName: data.recipientName,
    intro,
    detailsHtml,
    highlightBoxTitle: "Session Notes & Instructions",
    highlightBoxBody: [data.sessionDescription, data.instructions]
      .filter(Boolean)
      .join("\n\n"),
    secondaryLinkLabel: data.meetingLink ? `Meeting Link (${data.meetingLink})` : undefined,
    secondaryLinkUrl: data.meetingLink,
    ctaLabel: "View Session",
    ctaUrl,
  });

  const text = `${badgeLabel}: ${data.sessionTitle}\nDate: ${data.sessionDate} (${data.startTime} - ${data.endTime})\nMentor: ${data.mentorName}\nLink: ${data.meetingLink || "Dashboard"}`;

  return { templateName: "SESSION_RESCHEDULED", subject, html, text };
}

// ============================================================================
// 3. SESSION CANCELLED
// ============================================================================
export interface SessionCancelledEmailData {
  recipientName?: string;
  sessionTitle: string;
  mentorName: string;
  assignedTarget: string;
  originalDate: string;
  originalTime: string;
  cancelReason?: string;
  dashboardUrl?: string;
}

export function renderSessionCancelledTemplate(
  data: SessionCancelledEmailData
): RenderedEmailContent {
  const ctaUrl = data.dashboardUrl || "/participant/dashboard";
  const subject = `Session Cancelled: ${data.sessionTitle}`;
  const detailsHtml = [
    renderDetailRow("Session Title", data.sessionTitle),
    renderDetailRow("Mentor", data.mentorName),
    renderDetailRow("Assigned To", data.assignedTarget),
    renderDetailRow("Original Schedule", `${data.originalDate} (${data.originalTime})`),
  ].join("");

  const html = renderLayout({
    badgeLabel: "Session Cancelled",
    badgeColor: "red",
    heading: `Cancelled: ${data.sessionTitle}`,
    recipientName: data.recipientName,
    intro: `${data.mentorName} has cancelled this scheduled mentoring session.`,
    detailsHtml,
    highlightBoxTitle: "Cancellation Reason",
    highlightBoxBody:
      data.cancelReason || "Please check your HackKro dashboard for upcoming availability.",
    ctaLabel: "Open Dashboard",
    ctaUrl,
  });

  const text = `Session Cancelled: ${data.sessionTitle}\nMentor: ${data.mentorName}\nOriginal Date: ${data.originalDate} (${data.originalTime})\nReason: ${data.cancelReason || "N/A"}`;

  return { templateName: "SESSION_CANCELLED", subject, html, text };
}

// ============================================================================
// 4. NEW ASSIGNMENT ASSIGNED
// ============================================================================
export interface AssignmentEmailData {
  recipientName?: string;
  assignmentTitle: string;
  description?: string;
  assignedBy: string;
  assignedTarget: string;
  submissionDeadline: string;
  instructions?: string;
  resourceUrl?: string;
  assignmentUrl?: string;
}

export function renderNewAssignmentAssignedTemplate(
  data: AssignmentEmailData
): RenderedEmailContent {
  const ctaUrl = data.assignmentUrl || "/participant/dashboard";
  const subject = `New Assignment: ${data.assignmentTitle} (Due ${data.submissionDeadline})`;
  const detailsHtml = [
    renderDetailRow("Assignment Title", data.assignmentTitle),
    renderDetailRow("Assigned By", data.assignedBy),
    renderDetailRow("Assigned To", data.assignedTarget),
    renderDetailRow("Submission Deadline", data.submissionDeadline),
  ].join("");

  const html = renderLayout({
    badgeLabel: "New Assignment",
    badgeColor: "blue",
    heading: data.assignmentTitle,
    recipientName: data.recipientName,
    intro: `${data.assignedBy} has assigned a new task/assignment to ${data.assignedTarget}. Review the details and deadline below.`,
    detailsHtml,
    highlightBoxTitle: "Description & Instructions",
    highlightBoxBody:
      [data.description, data.instructions].filter(Boolean).join("\n\n") ||
      "Complete the assigned deliverable before the submission deadline.",
    secondaryLinkLabel: data.resourceUrl ? "Open Attachment / Resource Link" : undefined,
    secondaryLinkUrl: data.resourceUrl,
    ctaLabel: "View Assignment",
    ctaUrl,
  });

  const text = `New Assignment: ${data.assignmentTitle}\nAssigned By: ${data.assignedBy}\nDeadline: ${data.submissionDeadline}\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "NEW_ASSIGNMENT_ASSIGNED", subject, html, text };
}

// ============================================================================
// 5. ASSIGNMENT UPDATED (updates, reassignment, or cancellation)
// ============================================================================
export interface AssignmentUpdatedEmailData extends AssignmentEmailData {
  updateAction?: "updated" | "cancelled" | "reassigned";
  updateSummary?: string;
}

export function renderAssignmentUpdatedTemplate(
  data: AssignmentUpdatedEmailData
): RenderedEmailContent {
  const ctaUrl = data.assignmentUrl || "/participant/dashboard";
  const action = data.updateAction || "updated";
  const badgeLabel =
    action === "cancelled"
      ? "Assignment Cancelled"
      : action === "reassigned"
      ? "Assignment Reassigned"
      : "Assignment Updated";

  const subject =
    action === "cancelled"
      ? `Assignment Cancelled: ${data.assignmentTitle}`
      : action === "reassigned"
      ? `Assignment Reassigned: ${data.assignmentTitle}`
      : `Assignment Updated: ${data.assignmentTitle}`;

  const intro =
    action === "cancelled"
      ? `${data.assignedBy} has cancelled the assignment "${data.assignmentTitle}".`
      : action === "reassigned"
      ? `The assignment "${data.assignmentTitle}" has been reassigned to ${data.assignedTarget}.`
      : `${data.assignedBy} updated the details for "${data.assignmentTitle}".`;

  const detailsHtml = [
    renderDetailRow("Assignment Title", data.assignmentTitle),
    renderDetailRow("Updated By", data.assignedBy),
    renderDetailRow("Assigned To", data.assignedTarget),
    renderDetailRow("Submission Deadline", data.submissionDeadline),
  ].join("");

  const html = renderLayout({
    badgeLabel,
    badgeColor: action === "cancelled" ? "red" : "amber",
    heading: data.assignmentTitle,
    recipientName: data.recipientName,
    intro,
    detailsHtml,
    highlightBoxTitle: "Update Summary & Instructions",
    highlightBoxBody: [data.updateSummary, data.description, data.instructions]
      .filter(Boolean)
      .join("\n\n"),
    secondaryLinkLabel: data.resourceUrl ? "Attachment / Resource Link" : undefined,
    secondaryLinkUrl: data.resourceUrl,
    ctaLabel: "View Assignment",
    ctaUrl,
  });

  const text = `${badgeLabel}: ${data.assignmentTitle}\nUpdated By: ${data.assignedBy}\nDeadline: ${data.submissionDeadline}\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "ASSIGNMENT_UPDATED", subject, html, text };
}

// ============================================================================
// 6. ASSIGNMENT DEADLINE CHANGED
// ============================================================================
export interface AssignmentDeadlineChangedData extends AssignmentEmailData {
  previousDeadline?: string;
}

export function renderAssignmentDeadlineChangedTemplate(
  data: AssignmentDeadlineChangedData
): RenderedEmailContent {
  const ctaUrl = data.assignmentUrl || "/participant/dashboard";
  const subject = `Deadline Changed: ${data.assignmentTitle} (New Due: ${data.submissionDeadline})`;
  const detailsHtml = [
    renderDetailRow("Assignment Title", data.assignmentTitle),
    renderDetailRow("Assigned By", data.assignedBy),
    renderDetailRow("Assigned To", data.assignedTarget),
    data.previousDeadline
      ? renderDetailRow("Previous Deadline", data.previousDeadline)
      : "",
    renderDetailRow("New Submission Deadline", data.submissionDeadline),
  ].join("");

  const html = renderLayout({
    badgeLabel: "Deadline Changed",
    badgeColor: "amber",
    heading: `Updated Deadline: ${data.assignmentTitle}`,
    recipientName: data.recipientName,
    intro: `The submission deadline for "${data.assignmentTitle}" has changed. Please plan your deliverable accordingly.`,
    detailsHtml,
    highlightBoxTitle: "Task Instructions",
    highlightBoxBody: [data.description, data.instructions]
      .filter(Boolean)
      .join("\n\n"),
    secondaryLinkLabel: data.resourceUrl ? "Resource Link" : undefined,
    secondaryLinkUrl: data.resourceUrl,
    ctaLabel: "View Assignment",
    ctaUrl,
  });

  const text = `Deadline Changed: ${data.assignmentTitle}\nNew Deadline: ${data.submissionDeadline}\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "ASSIGNMENT_DEADLINE_CHANGED", subject, html, text };
}

// ============================================================================
// 7. NEW MENTOR ASSIGNED (also supports team membership notifications)
// ============================================================================
export interface MentorOrTeamEmailData {
  recipientName?: string;
  eventTypeLabel?: string;
  headline: string;
  summary: string;
  teamName: string;
  eventName?: string;
  mentorName?: string;
  projectTitle?: string;
  extraNotes?: string;
  dashboardUrl?: string;
}

export function renderNewMentorAssignedTemplate(
  data: MentorOrTeamEmailData
): RenderedEmailContent {
  const ctaUrl = data.dashboardUrl || "/participant/teams";
  const badgeLabel = data.eventTypeLabel || "New Mentor Assigned";
  const subject = `${badgeLabel}: ${data.teamName}${data.eventName ? ` (${data.eventName})` : ""}`;
  const detailsHtml = [
    renderDetailRow("Team", data.teamName),
    data.eventName ? renderDetailRow("Event / Track", data.eventName) : "",
    data.mentorName ? renderDetailRow("Mentor", data.mentorName) : "",
    data.projectTitle ? renderDetailRow("Project", data.projectTitle) : "",
  ].join("");

  const html = renderLayout({
    badgeLabel,
    badgeColor: "emerald",
    heading: data.headline,
    recipientName: data.recipientName,
    intro: data.summary,
    detailsHtml,
    highlightBoxTitle: data.extraNotes ? "Next Steps" : undefined,
    highlightBoxBody: data.extraNotes,
    ctaLabel: "Open Team Workspace",
    ctaUrl,
  });

  const text = `${data.headline}\nTeam: ${data.teamName}\n${data.summary}\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "NEW_MENTOR_ASSIGNED", subject, html, text };
}

// ============================================================================
// 8. IMPORTANT ANNOUNCEMENT
// ============================================================================
export interface AnnouncementEmailData {
  recipientName?: string;
  title: string;
  message: string;
  sentBy: string;
  audienceLabel: string;
  priority?: "normal" | "important" | "urgent";
  actionLabel?: string;
  actionUrl?: string;
}

export function renderImportantAnnouncementTemplate(
  data: AnnouncementEmailData
): RenderedEmailContent {
  const ctaUrl = data.actionUrl || "/participant/notifications";
  const badgeColor =
    data.priority === "urgent"
      ? "red"
      : data.priority === "important"
      ? "amber"
      : "blue";
  const subject = `[HackKro Announcement] ${data.title}`;
  const detailsHtml = [
    renderDetailRow("Published By", data.sentBy),
    renderDetailRow("Audience", data.audienceLabel),
    renderDetailRow(
      "Priority",
      (data.priority || "important").toUpperCase()
    ),
  ].join("");

  const html = renderLayout({
    badgeLabel: "Important Announcement",
    badgeColor,
    heading: data.title,
    recipientName: data.recipientName,
    intro: `An official announcement has been published on HackKro by ${data.sentBy}.`,
    detailsHtml,
    highlightBoxTitle: "Announcement Details",
    highlightBoxBody: data.message,
    ctaLabel: data.actionLabel || "View on HackKro",
    ctaUrl,
  });

  const text = `${subject}\nBy: ${data.sentBy}\n\n${data.message}\n\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "IMPORTANT_ANNOUNCEMENT", subject, html, text };
}

// ============================================================================
// 9. NEW FEEDBACK RECEIVED
// ============================================================================
export interface FeedbackEmailData {
  recipientName?: string;
  teamName: string;
  reviewerName: string;
  reviewerRole?: string;
  categoryLabel: string;
  ratingLabel?: string;
  comments: string;
  improvements?: string;
  dashboardUrl?: string;
}

export function renderNewFeedbackReceivedTemplate(
  data: FeedbackEmailData
): RenderedEmailContent {
  const ctaUrl = data.dashboardUrl || "/participant/dashboard";
  const subject = `New Feedback Received for ${data.teamName}`;
  const detailsHtml = [
    renderDetailRow("Team / Entry", data.teamName),
    renderDetailRow(
      "From",
      `${data.reviewerName}${data.reviewerRole ? ` (${data.reviewerRole})` : ""}`
    ),
    renderDetailRow("Category", data.categoryLabel),
    data.ratingLabel ? renderDetailRow("Rating / Score", data.ratingLabel) : "",
  ].join("");

  const bodyParts = [data.comments];
  if (data.improvements) {
    bodyParts.push(`Suggested Improvements:\n${data.improvements}`);
  }

  const html = renderLayout({
    badgeLabel: "New Feedback Received",
    badgeColor: "indigo",
    heading: `Feedback for ${data.teamName}`,
    recipientName: data.recipientName,
    intro: `${data.reviewerName} shared new feedback and remarks on HackKro.`,
    detailsHtml,
    highlightBoxTitle: "Comments & Remarks",
    highlightBoxBody: bodyParts.join("\n\n"),
    ctaLabel: "View Feedback",
    ctaUrl,
  });

  const text = `${subject}\nFrom: ${data.reviewerName}\n${bodyParts.join("\n\n")}\nOpen: ${safeHref(ctaUrl)}`;

  return { templateName: "NEW_FEEDBACK_RECEIVED", subject, html, text };
}
