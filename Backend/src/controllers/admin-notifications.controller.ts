import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { EmailNotificationLog } from "../models/email-notification-log.model";
import { AdminAnnouncement } from "../models/admin-announcement.model";
import { Participant } from "../models/participant.model";
import { Team } from "../models/team.model";
import { MentorAssignment } from "../models/mentor-assignment.model";
import { MentoringSession } from "../models/mentoring-session.model";
import { TaskAssignment } from "../models/task-assignment.model";
import { Notification } from "../models/notification.model";
import { getEffectiveEmailConfig } from "../services/email.service";
import {
  countRecipientsForAudience,
  triggerAnnouncementEmails,
  triggerMentorAssignedToTeamEmails,
  triggerSessionAssignedEmails,
  triggerTaskAssignmentEmails,
} from "../services/notification-events.service";
import {
  createTaskAssignmentSchema,
  updateTaskAssignmentSchema,
} from "../validators/mentor.validator";
import { sendSuccess, sendError } from "../utils/response";

function setNoStoreHeaders(res: Response) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const createAnnouncementSchema = z.object({
  title: z.string().min(3, "Announcement title must be at least 3 characters").trim(),
  message: z.string().min(5, "Announcement message must be at least 5 characters").trim(),
  targetAudience: z
    .enum(["all", "participant", "mentor", "judge", "placement_officer"])
    .default("all"),
  priority: z.enum(["normal", "important", "urgent"]).default("important"),
  actionLabel: z.string().trim().optional().default("Open HackKro"),
  actionUrl: z.string().trim().optional().default(""),
  explicitRecipientIds: z.array(z.string().min(1)).optional(),
});

const assignMentorToTeamSchema = z.object({
  mentorId: z.string().min(1, "Mentor ID is required"),
  teamId: z.string().min(1, "Team ID is required"),
  projectTitle: z.string().min(2).trim().optional(),
  projectDescription: z.string().trim().optional().default(""),
});

const adminCreateSessionSchema = z.object({
  mentorId: z.string().min(1, "Mentor ID is required"),
  sessionType: z.enum(["one_to_one", "group"]).default("one_to_one"),
  teamIds: z.array(z.string().min(1)).min(1, "Select at least one team"),
  title: z.string().min(3, "Session title is required").trim(),
  description: z.string().trim().optional().default(""),
  scheduledAt: z.string().min(1, "Scheduled date & time required"),
  durationMinutes: z.number().min(15).max(240).default(45),
  meetingLink: z.string().url("Valid meeting URL required").trim(),
  instructions: z.string().trim().optional().default(""),
});

export async function getAdminNotificationSummary(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const config = getEffectiveEmailConfig();

    const [total, sent, pending, failed, skipped, announcementsCount, activeTasksCount] =
      await Promise.all([
        EmailNotificationLog.countDocuments({}),
        EmailNotificationLog.countDocuments({ status: "Sent" }),
        EmailNotificationLog.countDocuments({ status: "Pending" }),
        EmailNotificationLog.countDocuments({ status: "Failed" }),
        EmailNotificationLog.countDocuments({ status: "Skipped" }),
        AdminAnnouncement.countDocuments({}),
        TaskAssignment.countDocuments({ status: "active" }),
      ]);

    // Never expose RESEND_API_KEY or any secret token to frontend
    return sendSuccess(res, {
      counts: {
        total,
        sent,
        pending,
        failed,
        skipped,
      },
      announcementsCount,
      activeTasksCount,
      emailConfig: {
        configured: config.configured,
        enabled: config.enabled,
        from: config.from,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminEmailLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);

    const status = String(req.query.status || "all").trim();
    const eventType = String(req.query.eventType || "all").trim();
    const recipientRole = String(req.query.recipientRole || "all").trim();
    const search = String(req.query.search || "").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));

    const query: any = {};
    if (status && status !== "all") query.status = status;
    if (eventType && eventType !== "all") query.eventType = eventType;
    if (recipientRole && recipientRole !== "all") query.recipientRole = recipientRole;
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { recipientEmail: rx },
        { recipientName: rx },
        { subject: rx },
        { eventType: rx },
        { notificationId: rx },
      ];
    }

    const [total, items, sentCount, pendingCount, failedCount, skippedCount, totalAll] =
      await Promise.all([
        EmailNotificationLog.countDocuments(query),
        EmailNotificationLog.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        EmailNotificationLog.countDocuments({ status: "Sent" }),
        EmailNotificationLog.countDocuments({ status: "Pending" }),
        EmailNotificationLog.countDocuments({ status: "Failed" }),
        EmailNotificationLog.countDocuments({ status: "Skipped" }),
        EmailNotificationLog.countDocuments({}),
      ]);

    return sendSuccess(res, {
      items: items.map((l) => ({
        id: l._id.toString(),
        notificationId: l.notificationId,
        eventType: l.eventType,
        templateName: l.templateName,
        recipientUserId: l.recipientUserId?.toString() || "",
        recipientEmail: l.recipientEmail,
        recipientName: l.recipientName,
        recipientRole: l.recipientRole,
        relatedEntityType: l.relatedEntityType,
        relatedEntityId: l.relatedEntityId,
        subject: l.subject,
        resendEmailId: l.resendEmailId || "",
        status: l.status,
        statusReason: l.statusReason || "",
        errorDetails: l.errorDetails || "",
        metadata: l.metadata || {},
        createdAt: l.createdAt,
        sentAt: l.sentAt || null,
      })),
      counts: {
        all: totalAll,
        sent: sentCount,
        pending: pendingCount,
        failed: failedCount,
        skipped: skippedCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminEmailLogDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const { id } = req.params;
    const log = mongoose.Types.ObjectId.isValid(id)
      ? await EmailNotificationLog.findById(id).lean()
      : await EmailNotificationLog.findOne({ notificationId: id }).lean();

    if (!log) {
      return sendError(res, "Email notification log not found", 404);
    }

    return sendSuccess(res, {
      id: log._id.toString(),
      notificationId: log.notificationId,
      eventType: log.eventType,
      templateName: log.templateName,
      recipientUserId: log.recipientUserId?.toString() || "",
      recipientEmail: log.recipientEmail,
      recipientName: log.recipientName,
      recipientRole: log.recipientRole,
      relatedEntityType: log.relatedEntityType,
      relatedEntityId: log.relatedEntityId,
      subject: log.subject,
      resendEmailId: log.resendEmailId || "",
      status: log.status,
      statusReason: log.statusReason || "",
      errorDetails: log.errorDetails || "",
      metadata: log.metadata || {},
      createdAt: log.createdAt,
      sentAt: log.sentAt || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminAnnouncements(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const items = await AdminAnnouncement.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return sendSuccess(
      res,
      items.map((a) => ({
        id: a._id.toString(),
        title: a.title,
        message: a.message,
        targetAudience: a.targetAudience,
        priority: a.priority,
        actionLabel: a.actionLabel || "",
        actionUrl: a.actionUrl || "",
        createdByName: a.createdByName,
        recipientCount: a.recipientCount,
        createdAt: a.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
}

export async function createAdminAnnouncement(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const validated = createAnnouncementSchema.parse(req.body);

    const recipientCount =
      validated.explicitRecipientIds && validated.explicitRecipientIds.length > 0
        ? validated.explicitRecipientIds.length
        : await countRecipientsForAudience(validated.targetAudience);

    const announcement = await AdminAnnouncement.create({
      title: validated.title,
      message: validated.message,
      targetAudience: validated.targetAudience,
      priority: validated.priority,
      actionLabel: validated.actionLabel,
      actionUrl: validated.actionUrl,
      createdByUserId: admin._id,
      createdByName: admin.fullName,
      recipientCount,
    });

    // Also create in-app Notification records for targeted users
    const userQuery: any =
      validated.explicitRecipientIds && validated.explicitRecipientIds.length > 0
        ? {
            _id: {
              $in: validated.explicitRecipientIds
                .filter((id) => mongoose.Types.ObjectId.isValid(id))
                .map((id) => new mongoose.Types.ObjectId(id)),
            },
          }
        : validated.targetAudience === "all"
        ? { role: { $in: ["participant", "mentor", "judge", "placement_officer"] } }
        : { role: validated.targetAudience };

    const targetUsers = await Participant.find(userQuery, "_id").lean();
    if (targetUsers.length > 0) {
      await Notification.insertMany(
        targetUsers.map((u) => ({
          participantId: u._id,
          type: "update" as const,
          title: `Announcement: ${validated.title}`,
          message: validated.message.slice(0, 240),
          read: false,
        }))
      );
    }

    await triggerAnnouncementEmails({
      announcement,
      explicitRecipientIds: validated.explicitRecipientIds,
    });

    return sendSuccess(
      res,
      {
        id: announcement._id.toString(),
        title: announcement.title,
        targetAudience: announcement.targetAudience,
        priority: announcement.priority,
        recipientCount: targetUsers.length,
        createdAt: announcement.createdAt,
      },
      "Important announcement published and queued for email delivery.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function adminAssignMentorToTeam(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const validated = assignMentorToTeamSchema.parse(req.body);

    if (
      !mongoose.Types.ObjectId.isValid(validated.mentorId) ||
      !mongoose.Types.ObjectId.isValid(validated.teamId)
    ) {
      return sendError(res, "Invalid mentorId or teamId format", 400);
    }

    const [mentor, team] = await Promise.all([
      Participant.findOne({ _id: validated.mentorId, role: "mentor" }),
      Team.findById(validated.teamId),
    ]);

    if (!mentor) {
      return sendError(res, "Target mentor account not found", 404);
    }
    if (!team) {
      return sendError(res, "Target team not found", 404);
    }

    const assignment = await MentorAssignment.findOneAndUpdate(
      { mentorId: mentor._id, teamId: team._id },
      {
        $setOnInsert: {
          mentorId: mentor._id,
          teamId: team._id,
          opportunityId: team.opportunityId,
          projectTitle: validated.projectTitle || `${team.name} Project`,
          projectDescription: validated.projectDescription || "",
          status: "On Track",
          progressPercent: 10,
          milestones: [],
          updates: [],
          assignedBy: admin.fullName,
        },
      },
      { upsert: true, new: true }
    );

    // In-app notifications for mentor + team participants
    const notifIds = new Set<string>([mentor._id.toString()]);
    if (team.leaderId) notifIds.add(team.leaderId.toString());
    for (const m of team.members || []) {
      if (m.participantId) notifIds.add(m.participantId.toString());
    }
    await Notification.insertMany(
      Array.from(notifIds).map((uid) => ({
        participantId: new mongoose.Types.ObjectId(uid),
        type: "update" as const,
        title: `Mentor Assigned: ${team.name}`,
        message:
          uid === mentor._id.toString()
            ? `${admin.fullName} assigned you as mentor for Team ${team.name} (${team.opportunityTitle}).`
            : `${mentor.fullName} has been assigned as mentor for your team ${team.name}.`,
        read: false,
      }))
    );

    await triggerMentorAssignedToTeamEmails({
      mentorId: mentor._id as any,
      teamId: team._id as any,
      projectTitle: assignment.projectTitle,
      assignedBy: admin.fullName,
    });

    return sendSuccess(
      res,
      assignment,
      "Mentor assigned to team and notifications queued.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function adminCreateSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const validated = adminCreateSessionSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(validated.mentorId)) {
      return sendError(res, "Invalid mentor ID", 400);
    }

    const mentor = await Participant.findOne({
      _id: validated.mentorId,
      role: "mentor",
    });
    if (!mentor) {
      return sendError(res, "Assigned mentor not found", 404);
    }

    const validTeamIds = validated.teamIds
      .filter((tid) => mongoose.Types.ObjectId.isValid(tid))
      .map((tid) => new mongoose.Types.ObjectId(tid));
    if (validTeamIds.length === 0) {
      return sendError(res, "Select at least one valid team", 400);
    }

    const session = await MentoringSession.create({
      mentorId: mentor._id,
      sessionType: validated.sessionType,
      teamIds: validTeamIds,
      title: validated.title,
      description: validated.description,
      scheduledAt: new Date(validated.scheduledAt),
      durationMinutes: validated.durationMinutes,
      meetingLink: validated.meetingLink,
      status: "upcoming",
      reminderSent: true,
    });

    const teams = await Team.find({ _id: { $in: validTeamIds } }).lean();
    const userIds = new Set<string>([mentor._id.toString()]);
    for (const t of teams) {
      if (t.leaderId) userIds.add(t.leaderId.toString());
      for (const m of t.members || []) {
        if (m.participantId) userIds.add(m.participantId.toString());
      }
    }
    await Notification.insertMany(
      Array.from(userIds).map((uid) => ({
        participantId: new mongoose.Types.ObjectId(uid),
        type: "reminder" as const,
        title: `Session Assigned by ${admin.fullName}: ${validated.title}`,
        message: `Mentoring session with ${mentor.fullName} scheduled for ${new Date(
          validated.scheduledAt
        ).toLocaleString()}.`,
        read: false,
      }))
    );

    await triggerSessionAssignedEmails({
      session,
      mentorName: mentor.fullName,
      instructions: validated.instructions,
      includeMentorRecipient: true,
    });

    return sendSuccess(
      res,
      session,
      "Session created & assigned notifications queued.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function adminCreateTaskAssignment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const validated = createTaskAssignmentSchema.parse(req.body);

    const participantObjectIds = (validated.assignedParticipantIds || [])
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const task = await TaskAssignment.create({
      title: validated.title,
      description: validated.description,
      instructions: validated.instructions,
      resourceUrl: validated.resourceUrl,
      dueDate: new Date(validated.dueDate),
      opportunityId: validated.opportunityId,
      teamId:
        validated.teamId && mongoose.Types.ObjectId.isValid(validated.teamId)
          ? new mongoose.Types.ObjectId(validated.teamId)
          : undefined,
      assignedParticipantIds: participantObjectIds,
      assignedByUserId: admin._id,
      assignedByName: admin.fullName,
      assignedByRole: "admin",
      status: "active",
    });

    await triggerTaskAssignmentEmails({
      task,
      action: "created",
      dedupeScope: `created-${task._id.toString()}`,
    });

    return sendSuccess(
      res,
      task,
      "Assignment created and participant notifications queued.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateTaskAssignment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid assignment ID", 400);
    }

    const task = await TaskAssignment.findById(id);
    if (!task) {
      return sendError(res, "Assignment not found", 404);
    }

    const validated = updateTaskAssignmentSchema.parse(req.body);
    const prevDueDate = new Date(task.dueDate);
    const prevTeam = task.teamId?.toString() || "";
    const prevParticipants = task.assignedParticipantIds.map((p) => p.toString()).join(",");

    let action: "updated" | "deadline_changed" | "cancelled" | "reassigned" = "updated";

    if (validated.title !== undefined) task.title = validated.title;
    if (validated.description !== undefined) task.description = validated.description;
    if (validated.instructions !== undefined) task.instructions = validated.instructions;
    if (validated.resourceUrl !== undefined) task.resourceUrl = validated.resourceUrl;
    if (validated.cancelReason !== undefined) task.cancelReason = validated.cancelReason;

    if (validated.dueDate !== undefined) {
      const nextDue = new Date(validated.dueDate);
      if (Number.isNaN(nextDue.getTime())) {
        return sendError(res, "Invalid submission deadline", 400);
      }
      if (nextDue.getTime() !== prevDueDate.getTime()) {
        action = "deadline_changed";
      }
      task.dueDate = nextDue;
    }

    if (validated.teamId !== undefined) {
      task.teamId =
        validated.teamId && mongoose.Types.ObjectId.isValid(validated.teamId)
          ? new mongoose.Types.ObjectId(validated.teamId)
          : undefined;
    }

    if (validated.assignedParticipantIds !== undefined) {
      task.assignedParticipantIds = validated.assignedParticipantIds
        .filter((pid) => mongoose.Types.ObjectId.isValid(pid))
        .map((pid) => new mongoose.Types.ObjectId(pid));
    }

    if (
      (task.teamId?.toString() || "") !== prevTeam ||
      task.assignedParticipantIds.map((p) => p.toString()).join(",") !== prevParticipants
    ) {
      action = "reassigned";
    }

    if (validated.status !== undefined) {
      task.status = validated.status;
      if (validated.status === "cancelled") {
        action = "cancelled";
      }
    }

    await task.save();

    await triggerTaskAssignmentEmails({
      task,
      action,
      previousDeadline: action === "deadline_changed" ? prevDueDate : undefined,
    });

    return sendSuccess(res, task, "Assignment updated and notifications queued.");
  } catch (err) {
    next(err);
  }
}

export async function getAdminNotificationOptions(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const [mentors, teams, participants] = await Promise.all([
      Participant.find({ role: "mentor" }, "fullName email").sort({ fullName: 1 }).lean(),
      Team.find({}, "name opportunityTitle").sort({ createdAt: -1 }).lean(),
      Participant.find({ role: "participant" }, "fullName email college")
        .sort({ fullName: 1 })
        .limit(100)
        .lean(),
    ]);

    return sendSuccess(res, {
      mentors: mentors.map((m) => ({
        id: m._id.toString(),
        name: m.fullName,
        email: m.email,
      })),
      teams: teams.map((t) => ({
        id: t._id.toString(),
        name: t.name,
        opportunityTitle: t.opportunityTitle,
      })),
      participants: participants.map((p) => ({
        id: p._id.toString(),
        name: p.fullName,
        email: p.email,
        college: p.college || "",
      })),
    });
  } catch (err) {
    next(err);
  }
}
