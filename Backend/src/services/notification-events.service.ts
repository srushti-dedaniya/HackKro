import mongoose from "mongoose";
import { IMentoringSession } from "../models/mentoring-session.model";
import { ITaskAssignment } from "../models/task-assignment.model";
import { IAdminAnnouncement } from "../models/admin-announcement.model";
import { Team } from "../models/team.model";
import { Participant } from "../models/participant.model";
import { MentorAssignment } from "../models/mentor-assignment.model";
import {
  dispatchEmailNotifications,
  EmailRecipientTarget,
  resolveRecipientsByAudience,
  resolveRecipientsByUserIds,
  resolveRecipientsFromTeams,
} from "./email.service";
import {
  renderAssignmentDeadlineChangedTemplate,
  renderAssignmentUpdatedTemplate,
  renderImportantAnnouncementTemplate,
  renderNewAssignmentAssignedTemplate,
  renderNewFeedbackReceivedTemplate,
  renderNewMentorAssignedTemplate,
  renderNewSessionAssignedTemplate,
  renderSessionCancelledTemplate,
  renderSessionRescheduledTemplate,
} from "./email-templates.service";

function formatDateTimeWindow(scheduledAt: Date, durationMinutes: number) {
  const start = new Date(scheduledAt);
  const end = new Date(start.getTime() + (durationMinutes || 45) * 60000);
  const sessionDate = start.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const startTime = start.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { sessionDate, startTime, endTime };
}

function formatDeadline(dt: Date | string | undefined): string {
  if (!dt) return "As scheduled on dashboard";
  const parsed = new Date(dt);
  if (Number.isNaN(parsed.getTime())) return String(dt);
  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ============================================================================
// A. SESSION EMAIL TRIGGERS
// ============================================================================

export async function triggerSessionAssignedEmails(params: {
  session: IMentoringSession;
  mentorName: string;
  instructions?: string;
  includeMentorRecipient?: boolean;
}) {
  const { recipients, teamNames } = await resolveRecipientsFromTeams(
    params.session.teamIds
  );

  if (params.includeMentorRecipient) {
    const mentorRecipients = await resolveRecipientsByUserIds([
      params.session.mentorId,
    ]);
    recipients.push(...mentorRecipients);
  }

  if (recipients.length === 0) return;

  const { sessionDate, startTime, endTime } = formatDateTimeWindow(
    params.session.scheduledAt,
    params.session.durationMinutes
  );
  const assignedTarget = teamNames.join(", ") || "Assigned Team";

  dispatchEmailNotifications({
    eventType: "SESSION_ASSIGNED",
    relatedEntityType: "session",
    relatedEntityId: params.session._id.toString(),
    preferenceCategory: "sessions",
    dedupeScope: `created-${params.session.createdAt?.getTime() || Date.now()}`,
    recipients,
    metadata: {
      sessionTitle: params.session.title,
      teamNames,
      mentorName: params.mentorName,
    },
    buildContent: (recipient) =>
      renderNewSessionAssignedTemplate({
        recipientName: recipient.name,
        sessionTitle: params.session.title,
        sessionDescription: params.session.description,
        mentorName: params.mentorName,
        assignedTarget,
        sessionDate,
        startTime,
        endTime,
        meetingLink: params.session.meetingLink,
        instructions: params.instructions,
        dashboardUrl:
          recipient.role === "mentor"
            ? "/mentor/sessions"
            : "/participant/dashboard",
      }),
  });
}

export async function triggerSessionUpdatedEmails(params: {
  session: IMentoringSession;
  mentorName: string;
  previousScheduledAt?: Date;
  previousDurationMinutes?: number;
  isRescheduled: boolean;
  isReminder?: boolean;
  dedupeScope?: string;
}) {
  const { recipients, teamNames } = await resolveRecipientsFromTeams(
    params.session.teamIds
  );
  if (recipients.length === 0) return;

  const { sessionDate, startTime, endTime } = formatDateTimeWindow(
    params.session.scheduledAt,
    params.session.durationMinutes
  );
  const prevWindow = params.previousScheduledAt
    ? formatDateTimeWindow(
        params.previousScheduledAt,
        params.previousDurationMinutes || params.session.durationMinutes
      )
    : null;

  const assignedTarget = teamNames.join(", ") || "Assigned Team";
  const eventType = params.isReminder
    ? "SESSION_REMINDER"
    : params.isRescheduled
    ? "SESSION_RESCHEDULED"
    : "SESSION_UPDATED";

  dispatchEmailNotifications({
    eventType,
    relatedEntityType: "session",
    relatedEntityId: params.session._id.toString(),
    preferenceCategory: "sessions",
    dedupeScope: params.dedupeScope || `upd-${Date.now()}`,
    recipients,
    metadata: {
      sessionTitle: params.session.title,
      teamNames,
      isRescheduled: params.isRescheduled,
    },
    buildContent: (recipient) =>
      renderSessionRescheduledTemplate({
        recipientName: recipient.name,
        sessionTitle: params.session.title,
        sessionDescription: params.session.description,
        mentorName: params.mentorName,
        assignedTarget,
        sessionDate,
        startTime,
        endTime,
        meetingLink: params.session.meetingLink,
        previousDateTime: prevWindow
          ? `${prevWindow.sessionDate} (${prevWindow.startTime} - ${prevWindow.endTime})`
          : undefined,
        isReminder: params.isReminder,
        isGeneralUpdate: !params.isRescheduled && !params.isReminder,
        dashboardUrl:
          recipient.role === "mentor"
            ? "/mentor/sessions"
            : "/participant/dashboard",
      }),
  });
}

export async function triggerSessionCancelledEmails(params: {
  session: IMentoringSession;
  mentorName: string;
}) {
  const { recipients, teamNames } = await resolveRecipientsFromTeams(
    params.session.teamIds
  );
  if (recipients.length === 0) return;

  const { sessionDate, startTime, endTime } = formatDateTimeWindow(
    params.session.scheduledAt,
    params.session.durationMinutes
  );

  dispatchEmailNotifications({
    eventType: "SESSION_CANCELLED",
    relatedEntityType: "session",
    relatedEntityId: params.session._id.toString(),
    preferenceCategory: "sessions",
    dedupeScope: "cancelled",
    recipients,
    metadata: {
      sessionTitle: params.session.title,
      teamNames,
      cancelReason: params.session.cancelReason,
    },
    buildContent: (recipient) =>
      renderSessionCancelledTemplate({
        recipientName: recipient.name,
        sessionTitle: params.session.title,
        mentorName: params.mentorName,
        assignedTarget: teamNames.join(", ") || "Assigned Team",
        originalDate: sessionDate,
        originalTime: `${startTime} - ${endTime}`,
        cancelReason: params.session.cancelReason,
        dashboardUrl: "/participant/dashboard",
      }),
  });
}

// ============================================================================
// B. ASSIGNMENT / TASK EMAIL TRIGGERS
// ============================================================================

async function resolveTaskRecipients(task: {
  teamId?: mongoose.Types.ObjectId | string;
  assignedParticipantIds?: (mongoose.Types.ObjectId | string)[];
}): Promise<{ recipients: EmailRecipientTarget[]; targetLabel: string }> {
  const allRecipients: EmailRecipientTarget[] = [];
  let targetLabel = "Assigned Participant(s)";

  if (task.teamId) {
    const res = await resolveRecipientsFromTeams([task.teamId]);
    allRecipients.push(...res.recipients);
    if (res.teamNames.length > 0) {
      targetLabel = `Team ${res.teamNames[0]}`;
    }
  }

  if (task.assignedParticipantIds && task.assignedParticipantIds.length > 0) {
    const directUsers = await resolveRecipientsByUserIds(task.assignedParticipantIds);
    allRecipients.push(...directUsers);
    if (!task.teamId && directUsers.length === 1) {
      targetLabel = directUsers[0].name || directUsers[0].email;
    }
  }

  return { recipients: allRecipients, targetLabel };
}

export async function triggerTaskAssignmentEmails(params: {
  task: ITaskAssignment;
  action: "created" | "updated" | "deadline_changed" | "cancelled" | "reassigned";
  previousDeadline?: Date;
  updateSummary?: string;
  dedupeScope?: string;
}) {
  const { recipients, targetLabel } = await resolveTaskRecipients({
    teamId: params.task.teamId,
    assignedParticipantIds: params.task.assignedParticipantIds,
  });

  if (recipients.length === 0) return;

  const deadlineText = formatDeadline(params.task.dueDate);
  const previousDeadlineText = params.previousDeadline
    ? formatDeadline(params.previousDeadline)
    : undefined;
  const assignmentUrl = "/participant/submissions";

  const eventType =
    params.action === "created"
      ? "ASSIGNMENT_CREATED"
      : params.action === "deadline_changed"
      ? "ASSIGNMENT_DEADLINE_CHANGED"
      : params.action === "cancelled"
      ? "ASSIGNMENT_CANCELLED"
      : params.action === "reassigned"
      ? "ASSIGNMENT_REASSIGNED"
      : "ASSIGNMENT_UPDATED";

  dispatchEmailNotifications({
    eventType,
    relatedEntityType: "assignment",
    relatedEntityId: params.task._id.toString(),
    preferenceCategory: "assignments",
    dedupeScope: params.dedupeScope || `${params.action}-${Date.now()}`,
    recipients,
    metadata: {
      assignmentTitle: params.task.title,
      assignedBy: params.task.assignedByName,
      targetLabel,
    },
    buildContent: (recipient) => {
      if (params.action === "created") {
        return renderNewAssignmentAssignedTemplate({
          recipientName: recipient.name,
          assignmentTitle: params.task.title,
          description: params.task.description,
          assignedBy: params.task.assignedByName,
          assignedTarget: targetLabel,
          submissionDeadline: deadlineText,
          instructions: params.task.instructions,
          resourceUrl: params.task.resourceUrl,
          assignmentUrl,
        });
      }
      if (params.action === "deadline_changed") {
        return renderAssignmentDeadlineChangedTemplate({
          recipientName: recipient.name,
          assignmentTitle: params.task.title,
          description: params.task.description,
          assignedBy: params.task.assignedByName,
          assignedTarget: targetLabel,
          submissionDeadline: deadlineText,
          previousDeadline: previousDeadlineText,
          instructions: params.task.instructions,
          resourceUrl: params.task.resourceUrl,
          assignmentUrl,
        });
      }
      return renderAssignmentUpdatedTemplate({
        recipientName: recipient.name,
        assignmentTitle: params.task.title,
        description: params.task.description,
        assignedBy: params.task.assignedByName,
        assignedTarget: targetLabel,
        submissionDeadline: deadlineText,
        instructions: params.task.instructions,
        resourceUrl: params.task.resourceUrl,
        assignmentUrl,
        updateAction:
          params.action === "cancelled"
            ? "cancelled"
            : params.action === "reassigned"
            ? "reassigned"
            : "updated",
        updateSummary: params.updateSummary || params.task.cancelReason,
      });
    },
  });
}

export async function triggerMilestoneAssignmentEmail(params: {
  teamId: mongoose.Types.ObjectId | string;
  mentorName: string;
  milestoneId: string;
  milestoneTitle: string;
  milestoneDescription?: string;
  dueDate?: Date;
  previousDueDate?: Date;
  action: "created" | "deadline_changed" | "updated";
}) {
  const { recipients, teamNames } = await resolveRecipientsFromTeams([
    params.teamId,
  ]);
  if (recipients.length === 0) return;

  const targetLabel = teamNames[0] ? `Team ${teamNames[0]}` : "Assigned Team";
  const deadlineText = formatDeadline(params.dueDate);
  const previousDeadlineText = params.previousDueDate
    ? formatDeadline(params.previousDueDate)
    : undefined;

  const eventType =
    params.action === "created"
      ? "ASSIGNMENT_CREATED"
      : params.action === "deadline_changed"
      ? "ASSIGNMENT_DEADLINE_CHANGED"
      : "ASSIGNMENT_UPDATED";

  dispatchEmailNotifications({
    eventType,
    relatedEntityType: "milestone",
    relatedEntityId: `${params.teamId.toString()}:${params.milestoneId}`,
    preferenceCategory: "assignments",
    dedupeScope: `${params.action}-${Date.now()}`,
    recipients,
    metadata: {
      milestoneTitle: params.milestoneTitle,
      teamName: teamNames[0],
      mentorName: params.mentorName,
    },
    buildContent: (recipient) => {
      if (params.action === "created") {
        return renderNewAssignmentAssignedTemplate({
          recipientName: recipient.name,
          assignmentTitle: params.milestoneTitle,
          description: params.milestoneDescription,
          assignedBy: params.mentorName,
          assignedTarget: targetLabel,
          submissionDeadline: deadlineText,
          assignmentUrl: "/participant/dashboard",
        });
      }
      if (params.action === "deadline_changed") {
        return renderAssignmentDeadlineChangedTemplate({
          recipientName: recipient.name,
          assignmentTitle: params.milestoneTitle,
          description: params.milestoneDescription,
          assignedBy: params.mentorName,
          assignedTarget: targetLabel,
          submissionDeadline: deadlineText,
          previousDeadline: previousDeadlineText,
          assignmentUrl: "/participant/dashboard",
        });
      }
      return renderAssignmentUpdatedTemplate({
        recipientName: recipient.name,
        assignmentTitle: params.milestoneTitle,
        description: params.milestoneDescription,
        assignedBy: params.mentorName,
        assignedTarget: targetLabel,
        submissionDeadline: deadlineText,
        assignmentUrl: "/participant/dashboard",
        updateAction: "updated",
      });
    },
  });
}

// ============================================================================
// C. MENTOR ASSIGNED, TEAM MEMBERSHIP, ANNOUNCEMENTS & FEEDBACK
// ============================================================================

export async function triggerMentorAssignedToTeamEmails(params: {
  mentorId: mongoose.Types.ObjectId | string;
  teamId: mongoose.Types.ObjectId | string;
  projectTitle?: string;
  assignedBy?: string;
}) {
  const [team, mentorRecipients, teamRes] = await Promise.all([
    Team.findById(params.teamId).lean(),
    resolveRecipientsByUserIds([params.mentorId]),
    resolveRecipientsFromTeams([params.teamId]),
  ]);

  if (!team) return;
  const mentor = mentorRecipients[0];
  const recipients = [...teamRes.recipients, ...mentorRecipients];
  if (recipients.length === 0) return;

  dispatchEmailNotifications({
    eventType: "MENTOR_ASSIGNED",
    relatedEntityType: "team",
    relatedEntityId: team._id.toString(),
    preferenceCategory: "teamUpdates",
    dedupeScope: `mentor-${params.mentorId.toString()}`,
    recipients,
    metadata: {
      teamName: team.name,
      mentorName: mentor?.name || "HackKro Mentor",
      assignedBy: params.assignedBy || "HackKro Admin",
    },
    buildContent: (recipient) =>
      renderNewMentorAssignedTemplate({
        recipientName: recipient.name,
        eventTypeLabel: "New Mentor Assigned",
        headline:
          recipient.role === "mentor"
            ? `You have been assigned to Team ${team.name}`
            : `Meet Your Team Mentor: ${mentor?.name || "HackKro Mentor"}`,
        summary:
          recipient.role === "mentor"
            ? `${params.assignedBy || "HackKro Administration"} assigned you to guide Team ${team.name} for ${team.opportunityTitle}.`
            : `${mentor?.name || "A HackKro mentor"} has been assigned to mentor your team (${team.name}) for ${team.opportunityTitle}.`,
        teamName: team.name,
        eventName: team.opportunityTitle,
        mentorName: mentor?.name || "HackKro Mentor",
        projectTitle: params.projectTitle,
        dashboardUrl:
          recipient.role === "mentor"
            ? `/mentor/teams/${team._id.toString()}`
            : "/participant/teams",
      }),
  });
}

export async function triggerTeamMemberJoinedEmails(params: {
  teamId: mongoose.Types.ObjectId | string;
  joinedMemberName: string;
  joinedMemberEmail: string;
}) {
  const [team, teamRes, mentorAssignments] = await Promise.all([
    Team.findById(params.teamId).lean(),
    resolveRecipientsFromTeams([params.teamId]),
    MentorAssignment.find({ teamId: params.teamId }).lean(),
  ]);

  if (!team) return;

  const mentorRecipients =
    mentorAssignments.length > 0
      ? await resolveRecipientsByUserIds(mentorAssignments.map((a) => a.mentorId))
      : [];

  const recipients = [...teamRes.recipients, ...mentorRecipients];
  if (recipients.length === 0) return;

  dispatchEmailNotifications({
    eventType: "TEAM_MEMBER_JOINED",
    relatedEntityType: "team",
    relatedEntityId: team._id.toString(),
    preferenceCategory: "teamUpdates",
    dedupeScope: `joined-${params.joinedMemberEmail.toLowerCase()}`,
    recipients,
    metadata: {
      teamName: team.name,
      joinedMemberEmail: params.joinedMemberEmail,
    },
    buildContent: (recipient) => {
      const isJoiningUser =
        recipient.email.toLowerCase() === params.joinedMemberEmail.toLowerCase();
      return renderNewMentorAssignedTemplate({
        recipientName: recipient.name,
        eventTypeLabel: "Team Membership Update",
        headline: isJoiningUser
          ? `Welcome to Team ${team.name}`
          : `New Member Joined Team ${team.name}`,
        summary: isJoiningUser
          ? `You are now an active member of Team ${team.name} for ${team.opportunityTitle}.`
          : `${params.joinedMemberName} (${params.joinedMemberEmail}) joined Team ${team.name} for ${team.opportunityTitle}.`,
        teamName: team.name,
        eventName: team.opportunityTitle,
        extraNotes: `Current team size: ${team.members.length}/${team.maxSize} members.`,
        dashboardUrl:
          recipient.role === "mentor"
            ? `/mentor/teams/${team._id.toString()}`
            : "/participant/teams",
      });
    },
  });
}

export async function triggerAnnouncementEmails(params: {
  announcement: IAdminAnnouncement;
  explicitRecipientIds?: string[];
}) {
  let recipients: EmailRecipientTarget[] = [];
  if (params.explicitRecipientIds && params.explicitRecipientIds.length > 0) {
    recipients = await resolveRecipientsByUserIds(params.explicitRecipientIds);
  } else {
    recipients = await resolveRecipientsByAudience(params.announcement.targetAudience);
  }

  if (recipients.length === 0) return 0;

  const audienceMap: Record<string, string> = {
    all: "All HackKro Users",
    participant: "Participants",
    mentor: "Mentors",
    judge: "Judges",
    placement_officer: "Placement Officers",
  };

  dispatchEmailNotifications({
    eventType: "ANNOUNCEMENT_SENT",
    relatedEntityType: "announcement",
    relatedEntityId: params.announcement._id.toString(),
    preferenceCategory: "announcements",
    dedupeScope: "broadcast",
    recipients,
    metadata: {
      title: params.announcement.title,
      audience: params.announcement.targetAudience,
      priority: params.announcement.priority,
    },
    buildContent: (recipient) =>
      renderImportantAnnouncementTemplate({
        recipientName: recipient.name,
        title: params.announcement.title,
        message: params.announcement.message,
        sentBy: params.announcement.createdByName,
        audienceLabel:
          audienceMap[params.announcement.targetAudience] || "HackKro Community",
        priority: params.announcement.priority,
        actionLabel: params.announcement.actionLabel || "Open HackKro",
        actionUrl:
          params.announcement.actionUrl ||
          (recipient.role === "mentor"
            ? "/mentor/dashboard"
            : recipient.role === "judge"
            ? "/judge/dashboard"
            : recipient.role === "placement_officer"
            ? "/placement/dashboard"
            : "/participant/notifications"),
      }),
  });

  return recipients.length;
}

export async function triggerFeedbackReceivedEmails(params: {
  teamId?: mongoose.Types.ObjectId | string;
  participantIds?: (mongoose.Types.ObjectId | string)[];
  teamName: string;
  feedbackId: string;
  reviewerName: string;
  reviewerRole?: string;
  categoryLabel: string;
  ratingLabel?: string;
  comments: string;
  improvements?: string;
}) {
  const recipients: EmailRecipientTarget[] = [];
  if (params.teamId) {
    const teamRes = await resolveRecipientsFromTeams([params.teamId]);
    recipients.push(...teamRes.recipients);
  }
  if (params.participantIds && params.participantIds.length > 0) {
    const direct = await resolveRecipientsByUserIds(params.participantIds);
    recipients.push(...direct);
  }

  if (recipients.length === 0) return;

  dispatchEmailNotifications({
    eventType: "FEEDBACK_RECEIVED",
    relatedEntityType: "feedback",
    relatedEntityId: params.feedbackId,
    preferenceCategory: "feedback",
    dedupeScope: "submitted",
    recipients,
    metadata: {
      teamName: params.teamName,
      reviewerName: params.reviewerName,
      categoryLabel: params.categoryLabel,
    },
    buildContent: (recipient) =>
      renderNewFeedbackReceivedTemplate({
        recipientName: recipient.name,
        teamName: params.teamName,
        reviewerName: params.reviewerName,
        reviewerRole: params.reviewerRole,
        categoryLabel: params.categoryLabel,
        ratingLabel: params.ratingLabel,
        comments: params.comments,
        improvements: params.improvements,
        dashboardUrl: "/participant/dashboard",
      }),
  });
}

export async function countRecipientsForAudience(
  audience: "all" | "participant" | "mentor" | "judge" | "placement_officer"
): Promise<number> {
  const query =
    audience === "all"
      ? { role: { $in: ["participant", "mentor", "judge", "placement_officer"] } }
      : { role: audience };
  return Participant.countDocuments(query);
}
