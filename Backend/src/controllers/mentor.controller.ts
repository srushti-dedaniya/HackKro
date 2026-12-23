import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { MentorAssignment } from "../models/mentor-assignment.model";
import { MentoringSession } from "../models/mentoring-session.model";
import { MentorMessage } from "../models/mentor-message.model";
import { MentorFeedback } from "../models/mentor-feedback.model";
import { Team } from "../models/team.model";
import { Opportunity } from "../models/opportunity.model";
import { Submission } from "../models/submission.model";
import { Notification } from "../models/notification.model";
import { TaskAssignment } from "../models/task-assignment.model";
import {
  triggerFeedbackReceivedEmails,
  triggerMilestoneAssignmentEmail,
  triggerSessionAssignedEmails,
  triggerSessionCancelledEmails,
  triggerSessionUpdatedEmails,
  triggerTaskAssignmentEmails,
} from "../services/notification-events.service";
import { sendSuccess, sendError } from "../utils/response";
import {
  updateMentorProfileSchema,
  updateTeamProgressSchema,
  createSessionSchema,
  updateSessionSchema,
  cancelSessionSchema,
  sendMentorMessageSchema,
  createFeedbackSchema,
  createTaskAssignmentSchema,
  updateTaskAssignmentSchema,
} from "../validators/mentor.validator";

async function getMentorAssignedTeamIds(mentorId: mongoose.Types.ObjectId) {
  const assignments = await MentorAssignment.find({ mentorId }).lean();
  return {
    assignments,
    teamIdSet: new Set(assignments.map((a) => a.teamId.toString())),
  };
}

async function notifyTeamMembers(
  teamIds: mongoose.Types.ObjectId[],
  type: "reminder" | "update",
  title: string,
  message: string
) {
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const memberIds = new Set<string>();
  for (const t of teams) {
    if (t.leaderId) memberIds.add(t.leaderId.toString());
    for (const m of t.members || []) {
      if (m.participantId) memberIds.add(m.participantId.toString());
    }
  }
  const docs = Array.from(memberIds).map((pid) => ({
    participantId: new mongoose.Types.ObjectId(pid),
    type,
    title,
    message,
    read: false,
  }));
  if (docs.length > 0) {
    await Notification.insertMany(docs);
  }
}

export async function getMentorDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;

    const [assignments, sessions, feedbacks, unreadDoubtsCount] = await Promise.all([
      MentorAssignment.find({ mentorId }).sort({ updatedAt: -1 }).lean(),
      MentoringSession.find({ mentorId }).sort({ scheduledAt: 1 }).lean(),
      MentorFeedback.find({ mentorId }).sort({ createdAt: -1 }).lean(),
      MentorMessage.countDocuments({
        mentorId,
        senderRole: "participant",
        readByMentor: false,
      }),
    ]);

    const teamIds = assignments.map((a) => a.teamId);
    const oppIds = Array.from(new Set(assignments.map((a) => a.opportunityId)));
    const [teams, opps] = await Promise.all([
      Team.find({ _id: { $in: teamIds } }).lean(),
      Opportunity.find({ _id: { $in: oppIds } }).lean(),
    ]);

    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));
    const oppMap = new Map(opps.map((o) => [o._id.toString(), o]));

    const upcomingSessions = sessions.filter((s) => s.status === "upcoming");
    const completedSessions = sessions.filter((s) => s.status === "completed");

    // Count assigned teams that do not yet have any feedback or completed sessions without feedback
    const feedbackTeamIds = new Set(feedbacks.map((f) => f.teamId.toString()));
    const feedbackSessionIds = new Set(
      feedbacks.filter((f) => f.sessionId).map((f) => f.sessionId!.toString())
    );
    const pendingFeedbackTeams = assignments.filter(
      (a) => !feedbackTeamIds.has(a.teamId.toString())
    ).length;
    const pendingSessionFeedback = completedSessions.filter(
      (s) => !feedbackSessionIds.has(s._id.toString())
    ).length;
    const pendingFeedbackCount = pendingFeedbackTeams + pendingSessionFeedback;

    const assignedTeamsPreview = assignments.slice(0, 6).map((a) => {
      const team = teamMap.get(a.teamId.toString());
      const opp = oppMap.get(a.opportunityId);
      const completedMilestones = a.milestones.filter(
        (m) => m.status === "completed"
      ).length;
      return {
        id: a.teamId.toString(),
        assignmentId: a._id.toString(),
        teamName: team?.name || "Assigned Team",
        eventId: a.opportunityId,
        eventTitle: opp?.title || team?.opportunityTitle || "HackKro Event",
        projectTitle: a.projectTitle,
        status: a.status,
        progressPercent: a.progressPercent,
        memberCount: team?.members?.length || 0,
        completedMilestones,
        totalMilestones: a.milestones.length,
      };
    });

    const upcomingSessionsPreview = upcomingSessions.slice(0, 5).map((s) => ({
      id: s._id.toString(),
      title: s.title,
      sessionType: s.sessionType,
      scheduledAt: s.scheduledAt,
      durationMinutes: s.durationMinutes,
      meetingLink: s.meetingLink,
      status: s.status,
      teams: s.teamIds.map((tid) => ({
        id: tid.toString(),
        name: teamMap.get(tid.toString())?.name || "Team",
      })),
    }));

    // Build recent activities chronologically from sessions, feedbacks, and team updates
    const activities: {
      id: string;
      type: "session" | "feedback" | "milestone";
      title: string;
      subtitle: string;
      timestamp: Date;
    }[] = [];

    for (const s of sessions.slice(-5)) {
      const names = s.teamIds
        .map((tid) => teamMap.get(tid.toString())?.name || "Team")
        .join(", ");
      activities.push({
        id: `sess-${s._id.toString()}`,
        type: "session",
        title:
          s.status === "completed"
            ? `Completed session: ${s.title}`
            : s.status === "cancelled"
            ? `Cancelled session: ${s.title}`
            : `Scheduled session: ${s.title}`,
        subtitle: `${s.sessionType === "group" ? "Group" : "1:1"} with ${names}`,
        timestamp: s.updatedAt || s.createdAt,
      });
    }

    for (const f of feedbacks.slice(0, 4)) {
      const tName = teamMap.get(f.teamId.toString())?.name || "Team";
      activities.push({
        id: `fb-${f._id.toString()}`,
        type: "feedback",
        title: `Submitted ${f.rating}/5 ${f.category} feedback for ${tName}`,
        subtitle: f.comments.slice(0, 80),
        timestamp: f.createdAt,
      });
    }

    for (const a of assignments) {
      const tName = teamMap.get(a.teamId.toString())?.name || "Team";
      const latestUpdate = a.updates[a.updates.length - 1];
      if (latestUpdate) {
        activities.push({
          id: `upd-${a._id.toString()}-${latestUpdate.id}`,
          type: "milestone",
          title: `${tName}: Progress at ${a.progressPercent}%`,
          subtitle: latestUpdate.message.slice(0, 80),
          timestamp: latestUpdate.createdAt,
        });
      }
    }

    activities.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return sendSuccess(res, {
      stats: {
        totalAssignedTeams: assignments.length,
        upcomingSessionsCount: upcomingSessions.length,
        pendingFeedbackCount,
        completedSessionsCount: completedSessions.length,
        unreadDoubtsCount,
      },
      assignedTeams: assignedTeamsPreview,
      upcomingSessions: upcomingSessionsPreview,
      recentActivities: activities.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMentorProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const profile = req.participant!.toObject();
    delete (profile as any).passwordHash;
    return sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
}

export async function updateMentorProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const validated = updateMentorProfileSchema.parse(req.body);
    const mentor = req.participant!;

    if (validated.fullName !== undefined) mentor.fullName = validated.fullName;
    if (validated.phone !== undefined) mentor.phone = validated.phone;
    if (validated.designation !== undefined) mentor.designation = validated.designation;
    if (validated.organization !== undefined) mentor.organization = validated.organization;
    if (validated.bio !== undefined) mentor.bio = validated.bio;
    if (validated.expertiseAreas !== undefined)
      mentor.expertiseAreas = validated.expertiseAreas;
    if (validated.skills !== undefined) mentor.skills = validated.skills;
    if (validated.experienceYears !== undefined)
      mentor.experienceYears = validated.experienceYears;
    if (validated.availabilityStatus !== undefined)
      mentor.availabilityStatus = validated.availabilityStatus;
    if (validated.availabilitySlots !== undefined)
      mentor.availabilitySlots = validated.availabilitySlots;
    if (validated.links !== undefined) {
      mentor.links = {
        ...mentor.links,
        ...validated.links,
      };
    }

    await mentor.save();
    const updated = mentor.toObject();
    delete (updated as any).passwordHash;
    return sendSuccess(res, updated, "Mentor profile updated successfully");
  } catch (err) {
    next(err);
  }
}

export async function getAssignedTeams(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const search = String(req.query.search || "").toLowerCase().trim();
    const eventFilter = String(req.query.eventId || "all");
    const statusFilter = String(req.query.status || "all");

    const assignments = await MentorAssignment.find({ mentorId })
      .sort({ updatedAt: -1 })
      .lean();

    const teamIds = assignments.map((a) => a.teamId);
    const oppIds = Array.from(new Set(assignments.map((a) => a.opportunityId)));

    const [teams, opps, unreadAgg, submissions] = await Promise.all([
      Team.find({ _id: { $in: teamIds } }).lean(),
      Opportunity.find({ _id: { $in: oppIds } }).lean(),
      MentorMessage.aggregate([
        {
          $match: {
            mentorId,
            senderRole: "participant",
            readByMentor: false,
          },
        },
        { $group: { _id: "$teamId", count: { $sum: 1 } } },
      ]),
      Submission.find({
        $or: [
          { teamId: { $in: teamIds.map((id) => id.toString()) } },
          { opportunityId: { $in: oppIds } },
        ],
      }).lean(),
    ]);

    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));
    const oppMap = new Map(opps.map((o) => [o._id.toString(), o]));
    const unreadMap = new Map(
      unreadAgg.map((r: any) => [r._id.toString(), r.count as number])
    );

    const results = assignments
      .map((a) => {
        const team = teamMap.get(a.teamId.toString());
        if (!team) return null;
        const opp = oppMap.get(a.opportunityId);
        const leader = team.members.find((m) => m.role === "leader") || team.members[0];

        const memberIds = new Set(
          team.members
            .map((m) => m.participantId?.toString())
            .filter(Boolean) as string[]
        );
        if (team.leaderId) memberIds.add(team.leaderId.toString());

        const teamSubs = submissions.filter(
          (s) =>
            s.teamId === team._id.toString() ||
            (s.opportunityId === a.opportunityId &&
              memberIds.has(s.participantId.toString()))
        );

        const completedMilestones = a.milestones.filter(
          (m) => m.status === "completed"
        ).length;

        return {
          id: team._id.toString(),
          assignmentId: a._id.toString(),
          teamName: team.name,
          teamCode: team.code,
          opportunityId: a.opportunityId,
          eventName: opp?.title || team.opportunityTitle,
          projectTitle: a.projectTitle,
          projectDescription: a.projectDescription,
          status: a.status,
          progressPercent: a.progressPercent,
          leaderName: leader?.name || "Team Leader",
          leaderEmail: leader?.email || "",
          members: team.members.map((m) => ({
            name: m.name,
            email: m.email,
            role: m.role,
          })),
          completedMilestones,
          totalMilestones: a.milestones.length,
          submissionsCount: teamSubs.length,
          unreadDoubtsCount: unreadMap.get(team._id.toString()) || 0,
          updatedAt: a.updatedAt,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter((item) => {
        if (eventFilter !== "all" && item.opportunityId !== eventFilter) return false;
        if (statusFilter !== "all" && item.status !== statusFilter) return false;
        if (search) {
          const hay = [
            item.teamName,
            item.projectTitle,
            item.projectDescription,
            item.eventName,
            item.leaderName,
            ...item.members.map((m) => m.name),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    const eventsFilterOptions = Array.from(oppMap.values()).map((o) => ({
      id: o._id.toString(),
      title: o.title,
    }));

    return sendSuccess(res, {
      teams: results,
      events: eventsFilterOptions,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAssignedTeamDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return sendError(res, "Invalid team identifier", 400);
    }

    const assignment = await MentorAssignment.findOne({
      mentorId,
      teamId: new mongoose.Types.ObjectId(teamId),
    }).lean();

    if (!assignment) {
      return sendError(
        res,
        "Team not found or not assigned to your mentor workspace",
        403
      );
    }

    const team = await Team.findById(teamId).lean();
    if (!team) {
      return sendError(res, "Team record not found", 404);
    }

    const memberIds = Array.from(
      new Set([
        team.leaderId?.toString(),
        ...team.members.map((m) => m.participantId?.toString()),
      ].filter(Boolean))
    ).map((id) => new mongoose.Types.ObjectId(id!));

    const [opportunity, submissions, sessions, feedbacks, unreadDoubtsCount] =
      await Promise.all([
        Opportunity.findById(assignment.opportunityId).lean(),
        Submission.find({
          $or: [
            { teamId: team._id.toString() },
            {
              opportunityId: assignment.opportunityId,
              participantId: { $in: memberIds },
            },
          ],
        })
          .sort({ submittedAt: -1 })
          .lean(),
        MentoringSession.find({ mentorId, teamIds: team._id })
          .sort({ scheduledAt: -1 })
          .lean(),
        MentorFeedback.find({ mentorId, teamId: team._id })
          .sort({ createdAt: -1 })
          .lean(),
        MentorMessage.countDocuments({
          mentorId,
          teamId: team._id,
          senderRole: "participant",
          readByMentor: false,
        }),
      ]);

    const leader = team.members.find((m) => m.role === "leader") || team.members[0];

    return sendSuccess(res, {
      id: team._id.toString(),
      assignmentId: assignment._id.toString(),
      teamName: team.name,
      teamCode: team.code,
      opportunityId: assignment.opportunityId,
      eventName: opportunity?.title || team.opportunityTitle,
      eventMode: opportunity?.mode || "Online",
      projectTitle: assignment.projectTitle,
      projectDescription: assignment.projectDescription,
      status: assignment.status,
      progressPercent: assignment.progressPercent,
      leaderName: leader?.name || "Team Leader",
      leaderEmail: leader?.email || "",
      members: team.members.map((m) => ({
        name: m.name,
        email: m.email,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
      milestones: assignment.milestones,
      updates: [...assignment.updates].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      submissions: submissions.map((s) => ({
        id: s._id.toString(),
        round: s.round,
        type: s.type,
        value: s.value,
        status: s.status,
        notes: s.notes || "",
        submittedAt: s.submittedAt,
      })),
      sessions: sessions.map((s) => ({
        id: s._id.toString(),
        title: s.title,
        sessionType: s.sessionType,
        scheduledAt: s.scheduledAt,
        durationMinutes: s.durationMinutes,
        meetingLink: s.meetingLink,
        status: s.status,
      })),
      feedbackHistory: feedbacks.map((f) => ({
        id: f._id.toString(),
        category: f.category,
        rating: f.rating,
        comments: f.comments,
        improvements: f.improvements,
        createdAt: f.createdAt,
      })),
      unreadDoubtsCount,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTeamProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return sendError(res, "Invalid team identifier", 400);
    }

    const validated = updateTeamProgressSchema.parse(req.body);

    const assignment = await MentorAssignment.findOne({
      mentorId,
      teamId: new mongoose.Types.ObjectId(teamId),
    });

    if (!assignment) {
      return sendError(
        res,
        "Team not found or not assigned to your mentor workspace",
        403
      );
    }

    const prevMilestonesMap = new Map(
      assignment.milestones.map((m) => [m.id, { ...m }])
    );

    if (validated.milestones !== undefined) {
      assignment.milestones = validated.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description || "",
        status: m.status,
        dueDate: m.dueDate ? new Date(m.dueDate) : undefined,
        completedAt: m.status === "completed" ? new Date() : undefined,
      }));

      // Automatically synchronize progress percentage from milestones unless explicitly set
      if (validated.progressPercent === undefined && assignment.milestones.length > 0) {
        const done = assignment.milestones.filter((m) => m.status === "completed").length;
        assignment.progressPercent = Math.round(
          (done / assignment.milestones.length) * 100
        );
      }
    }

    if (validated.progressPercent !== undefined) {
      assignment.progressPercent = validated.progressPercent;
    }

    if (validated.status !== undefined) {
      assignment.status = validated.status;
    }

    if (validated.newUpdateMessage) {
      assignment.updates.push({
        id: `upd-${Date.now()}`,
        authorName: mentor.fullName,
        authorRole: "mentor",
        message: validated.newUpdateMessage,
        createdAt: new Date(),
      });
    }

    await assignment.save();

    if (validated.milestones !== undefined) {
      for (const m of assignment.milestones) {
        const prev = prevMilestonesMap.get(m.id);
        if (!prev) {
          await notifyTeamMembers(
            [assignment.teamId],
            "update",
            `New Milestone Assigned: ${m.title}`,
            `${mentor.fullName} assigned a new milestone task: ${m.title}`
          );
          await triggerMilestoneAssignmentEmail({
            teamId: assignment.teamId,
            mentorName: mentor.fullName,
            milestoneId: m.id,
            milestoneTitle: m.title,
            milestoneDescription: m.description,
            dueDate: m.dueDate,
            action: "created",
          });
        } else {
          const prevDue = prev.dueDate ? new Date(prev.dueDate).getTime() : 0;
          const nextDue = m.dueDate ? new Date(m.dueDate).getTime() : 0;
          if (nextDue !== prevDue && m.dueDate) {
            await notifyTeamMembers(
              [assignment.teamId],
              "reminder",
              `Milestone Deadline Updated: ${m.title}`,
              `${mentor.fullName} updated the deadline for '${m.title}' to ${new Date(m.dueDate).toLocaleString()}.`
            );
            await triggerMilestoneAssignmentEmail({
              teamId: assignment.teamId,
              mentorName: mentor.fullName,
              milestoneId: m.id,
              milestoneTitle: m.title,
              milestoneDescription: m.description,
              dueDate: m.dueDate,
              previousDueDate: prev.dueDate,
              action: "deadline_changed",
            });
          } else if (
            prev.title !== m.title ||
            (prev.description || "") !== (m.description || "")
          ) {
            await triggerMilestoneAssignmentEmail({
              teamId: assignment.teamId,
              mentorName: mentor.fullName,
              milestoneId: m.id,
              milestoneTitle: m.title,
              milestoneDescription: m.description,
              dueDate: m.dueDate,
              action: "updated",
            });
          }
        }
      }
    }

    return sendSuccess(
      res,
      {
        status: assignment.status,
        progressPercent: assignment.progressPercent,
        milestones: assignment.milestones,
        updates: [...assignment.updates].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
      },
      "Team progress and milestones updated"
    );
  } catch (err) {
    next(err);
  }
}

export async function getMentorSessions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const statusFilter = String(req.query.status || "all");
    const typeFilter = String(req.query.type || "all");
    const teamIdFilter = String(req.query.teamId || "all");

    const filter: any = { mentorId };
    if (statusFilter !== "all") filter.status = statusFilter;
    if (typeFilter !== "all") filter.sessionType = typeFilter;
    if (teamIdFilter !== "all" && mongoose.Types.ObjectId.isValid(teamIdFilter)) {
      filter.teamIds = new mongoose.Types.ObjectId(teamIdFilter);
    }

    const [sessions, assignments] = await Promise.all([
      MentoringSession.find(filter).sort({ scheduledAt: 1 }).lean(),
      MentorAssignment.find({ mentorId }).lean(),
    ]);

    const allTeamIds = Array.from(
      new Set([
        ...assignments.map((a) => a.teamId.toString()),
        ...sessions.flatMap((s) => s.teamIds.map((t) => t.toString())),
      ])
    ).map((id) => new mongoose.Types.ObjectId(id));

    const teams = await Team.find({ _id: { $in: allTeamIds } }).lean();
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));

    return sendSuccess(res, {
      sessions: sessions.map((s) => ({
        id: s._id.toString(),
        sessionType: s.sessionType,
        title: s.title,
        description: s.description,
        scheduledAt: s.scheduledAt,
        durationMinutes: s.durationMinutes,
        meetingLink: s.meetingLink,
        status: s.status,
        reminderSent: s.reminderSent,
        cancelReason: s.cancelReason,
        teams: s.teamIds.map((tid) => ({
          id: tid.toString(),
          name: teamMap.get(tid.toString())?.name || "Team",
        })),
        createdAt: s.createdAt,
      })),
      assignedTeamOptions: assignments.map((a) => ({
        id: a.teamId.toString(),
        name: teamMap.get(a.teamId.toString())?.name || "Assigned Team",
        projectTitle: a.projectTitle,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createMentorSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const validated = createSessionSchema.parse(req.body);

    const { teamIdSet } = await getMentorAssignedTeamIds(mentorId);
    for (const tid of validated.teamIds) {
      if (!mongoose.Types.ObjectId.isValid(tid) || !teamIdSet.has(tid)) {
        return sendError(
          res,
          "You can only schedule sessions for teams assigned to you",
          403
        );
      }
    }

    const teamObjectIds = Array.from(new Set(validated.teamIds)).map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    const session = await MentoringSession.create({
      mentorId,
      sessionType: validated.sessionType,
      teamIds: teamObjectIds,
      title: validated.title,
      description: validated.description,
      scheduledAt: new Date(validated.scheduledAt),
      durationMinutes: validated.durationMinutes,
      meetingLink: validated.meetingLink,
      status: "upcoming",
      reminderSent: validated.sendReminder,
    });

    if (validated.sendReminder) {
      await notifyTeamMembers(
        teamObjectIds,
        "reminder",
        `Mentoring Session Scheduled: ${validated.title}`,
        `${mentor.fullName} scheduled a ${
          validated.sessionType === "group" ? "group" : "1:1"
        } mentoring session for ${new Date(validated.scheduledAt).toLocaleString()}. Join link: ${
          validated.meetingLink
        }`
      );
    }

    await triggerSessionAssignedEmails({
      session,
      mentorName: mentor.fullName,
    });

    return sendSuccess(res, session, "Mentoring session scheduled successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMentorSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid session ID", 400);
    }

    const session = await MentoringSession.findOne({ _id: id, mentorId });
    if (!session) {
      return sendError(res, "Session not found or access denied", 404);
    }

    const validated = updateSessionSchema.parse(req.body);

    if (validated.teamIds) {
      const { teamIdSet } = await getMentorAssignedTeamIds(mentorId);
      for (const tid of validated.teamIds) {
        if (!mongoose.Types.ObjectId.isValid(tid) || !teamIdSet.has(tid)) {
          return sendError(
            res,
            "All selected teams must be assigned to your mentor account",
            403
          );
        }
      }
      session.teamIds = Array.from(new Set(validated.teamIds)).map(
        (tid) => new mongoose.Types.ObjectId(tid)
      );
    }

    const prevScheduledAt = new Date(session.scheduledAt);
    const prevDurationMinutes = session.durationMinutes;
    const prevStatus = session.status;
    const hadReschedule =
      validated.scheduledAt !== undefined &&
      new Date(validated.scheduledAt).getTime() !== prevScheduledAt.getTime();
    const hadContentUpdate =
      (validated.title !== undefined && validated.title !== session.title) ||
      (validated.description !== undefined &&
        validated.description !== session.description) ||
      (validated.meetingLink !== undefined &&
        validated.meetingLink !== session.meetingLink) ||
      (validated.durationMinutes !== undefined &&
        validated.durationMinutes !== session.durationMinutes) ||
      validated.teamIds !== undefined;

    if (validated.sessionType !== undefined) session.sessionType = validated.sessionType;
    if (validated.title !== undefined) session.title = validated.title;
    if (validated.description !== undefined) session.description = validated.description;
    if (validated.scheduledAt !== undefined)
      session.scheduledAt = new Date(validated.scheduledAt);
    if (validated.durationMinutes !== undefined)
      session.durationMinutes = validated.durationMinutes;
    if (validated.meetingLink !== undefined) session.meetingLink = validated.meetingLink;
    if (validated.status !== undefined) session.status = validated.status;

    await session.save();

    if (prevStatus !== "cancelled" && session.status === "cancelled") {
      await notifyTeamMembers(
        session.teamIds,
        "update",
        `Mentoring Session Cancelled: ${session.title}`,
        `${mentor.fullName} cancelled the mentoring session.`
      );
      await triggerSessionCancelledEmails({
        session,
        mentorName: mentor.fullName,
      });
    } else if (hadReschedule || hadContentUpdate) {
      await notifyTeamMembers(
        session.teamIds,
        "reminder",
        hadReschedule
          ? `Session Rescheduled: ${session.title}`
          : `Session Updated: ${session.title}`,
        `${mentor.fullName} ${
          hadReschedule ? "rescheduled" : "updated details for"
        } mentoring session "${session.title}" (${new Date(
          session.scheduledAt
        ).toLocaleString()}). Join link: ${session.meetingLink}`
      );
      await triggerSessionUpdatedEmails({
        session,
        mentorName: mentor.fullName,
        previousScheduledAt: prevScheduledAt,
        previousDurationMinutes: prevDurationMinutes,
        isRescheduled: hadReschedule,
      });
    }

    return sendSuccess(res, session, "Session updated successfully");
  } catch (err) {
    next(err);
  }
}

export async function cancelMentorSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid session ID", 400);
    }

    const session = await MentoringSession.findOne({ _id: id, mentorId });
    if (!session) {
      return sendError(res, "Session not found or access denied", 404);
    }

    const validated = cancelSessionSchema.parse(req.body || {});
    session.status = "cancelled";
    session.cancelReason = validated.reason;
    await session.save();

    await notifyTeamMembers(
      session.teamIds,
      "update",
      `Mentoring Session Cancelled: ${session.title}`,
      `${mentor.fullName} cancelled the mentoring session (${validated.reason}).`
    );

    await triggerSessionCancelledEmails({
      session,
      mentorName: mentor.fullName,
    });

    return sendSuccess(res, session, "Session cancelled successfully");
  } catch (err) {
    next(err);
  }
}

export async function getDoubtThreads(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const assignments = await MentorAssignment.find({ mentorId }).lean();
    const teamIds = assignments.map((a) => a.teamId);

    const [teams, messages] = await Promise.all([
      Team.find({ _id: { $in: teamIds } }).lean(),
      MentorMessage.find({ mentorId, teamId: { $in: teamIds } })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));
    const threads = assignments.map((a) => {
      const tid = a.teamId.toString();
      const teamMsgs = messages.filter((m) => m.teamId.toString() === tid);
      const lastMsg = teamMsgs[teamMsgs.length - 1] || null;
      const unreadCount = teamMsgs.filter(
        (m) => m.senderRole === "participant" && !m.readByMentor
      ).length;

      return {
        teamId: tid,
        teamName: teamMap.get(tid)?.name || "Team",
        projectTitle: a.projectTitle,
        eventName: teamMap.get(tid)?.opportunityTitle || "HackKro Event",
        unreadCount,
        totalMessages: teamMsgs.length,
        lastMessage: lastMsg
          ? {
              content: lastMsg.content,
              senderName: lastMsg.senderName,
              senderRole: lastMsg.senderRole,
              createdAt: lastMsg.createdAt,
            }
          : null,
      };
    });

    threads.sort((a, b) => {
      if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
      const ta = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const tb = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return tb - ta;
    });

    return sendSuccess(res, threads);
  } catch (err) {
    next(err);
  }
}

export async function getTeamMessages(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return sendError(res, "Invalid team identifier", 400);
    }

    const assignment = await MentorAssignment.findOne({
      mentorId,
      teamId: new mongoose.Types.ObjectId(teamId),
    }).lean();

    if (!assignment) {
      return sendError(
        res,
        "Unauthorized: You cannot view messages of unassigned teams",
        403
      );
    }

    // Mark unread participant doubts as read when mentor opens the thread
    await MentorMessage.updateMany(
      {
        mentorId,
        teamId: new mongoose.Types.ObjectId(teamId),
        senderRole: "participant",
        readByMentor: false,
      },
      { $set: { readByMentor: true } }
    );

    const [team, messages] = await Promise.all([
      Team.findById(teamId).lean(),
      MentorMessage.find({
        mentorId,
        teamId: new mongoose.Types.ObjectId(teamId),
      })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    return sendSuccess(res, {
      teamId,
      teamName: team?.name || "Team",
      projectTitle: assignment.projectTitle,
      messages: messages.map((m) => ({
        id: m._id.toString(),
        senderRole: m.senderRole,
        senderName: m.senderName,
        messageType: m.messageType,
        content: m.content,
        resourceTitle: m.resourceTitle || "",
        resourceUrl: m.resourceUrl || "",
        readByMentor: m.readByMentor,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function sendTeamMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return sendError(res, "Invalid team identifier", 400);
    }

    const assignment = await MentorAssignment.findOne({
      mentorId,
      teamId: new mongoose.Types.ObjectId(teamId),
    }).lean();

    if (!assignment) {
      return sendError(
        res,
        "Unauthorized: You cannot send messages to unassigned teams",
        403
      );
    }

    const validated = sendMentorMessageSchema.parse(req.body);
    const hasResource = Boolean(validated.resourceUrl && validated.resourceUrl.trim());

    const msg = await MentorMessage.create({
      mentorId,
      teamId: new mongoose.Types.ObjectId(teamId),
      senderId: mentorId,
      senderRole: "mentor",
      senderName: mentor.fullName,
      messageType: hasResource ? "resource" : validated.messageType,
      content: validated.content,
      resourceTitle: validated.resourceTitle || "",
      resourceUrl: validated.resourceUrl || "",
      readByMentor: true,
    });

    await notifyTeamMembers(
      [new mongoose.Types.ObjectId(teamId)],
      "update",
      `Mentor Message from ${mentor.fullName}`,
      validated.content.slice(0, 120)
    );

    return sendSuccess(
      res,
      {
        id: msg._id.toString(),
        senderRole: msg.senderRole,
        senderName: msg.senderName,
        messageType: msg.messageType,
        content: msg.content,
        resourceTitle: msg.resourceTitle || "",
        resourceUrl: msg.resourceUrl || "",
        readByMentor: msg.readByMentor,
        createdAt: msg.createdAt,
      },
      "Message sent successfully",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function getMentorFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const teamFilter = String(req.query.teamId || "all");

    const filter: any = { mentorId };
    if (teamFilter !== "all" && mongoose.Types.ObjectId.isValid(teamFilter)) {
      filter.teamId = new mongoose.Types.ObjectId(teamFilter);
    }

    const [feedbacks, assignments, sessions] = await Promise.all([
      MentorFeedback.find(filter).sort({ createdAt: -1 }).lean(),
      MentorAssignment.find({ mentorId }).lean(),
      MentoringSession.find({ mentorId }).sort({ scheduledAt: -1 }).lean(),
    ]);

    const teamIds = assignments.map((a) => a.teamId);
    const teams = await Team.find({ _id: { $in: teamIds } }).lean();
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));
    const sessionMap = new Map(sessions.map((s) => [s._id.toString(), s]));

    return sendSuccess(res, {
      feedbacks: feedbacks.map((f) => {
        const team = teamMap.get(f.teamId.toString());
        const sess = f.sessionId ? sessionMap.get(f.sessionId.toString()) : null;
        return {
          id: f._id.toString(),
          teamId: f.teamId.toString(),
          teamName: team?.name || "Assigned Team",
          sessionId: f.sessionId?.toString() || "",
          sessionTitle: sess?.title || "",
          category: f.category,
          rating: f.rating,
          comments: f.comments,
          improvements: f.improvements,
          createdAt: f.createdAt,
        };
      }),
      teamOptions: assignments.map((a) => ({
        id: a.teamId.toString(),
        name: teamMap.get(a.teamId.toString())?.name || "Team",
        projectTitle: a.projectTitle,
      })),
      sessionOptions: sessions
        .filter((s) => s.status !== "cancelled")
        .map((s) => ({
          id: s._id.toString(),
          title: s.title,
          teamIds: s.teamIds.map((t) => t.toString()),
          scheduledAt: s.scheduledAt,
        })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createMentorFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const validated = createFeedbackSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(validated.teamId)) {
      return sendError(res, "Invalid team identifier", 400);
    }

    const assignment = await MentorAssignment.findOne({
      mentorId,
      teamId: new mongoose.Types.ObjectId(validated.teamId),
    }).lean();

    if (!assignment) {
      return sendError(
        res,
        "Unauthorized: Cannot submit feedback for an unassigned team",
        403
      );
    }

    let validSessionId: mongoose.Types.ObjectId | undefined;
    if (validated.sessionId && validated.sessionId.trim()) {
      if (!mongoose.Types.ObjectId.isValid(validated.sessionId)) {
        return sendError(res, "Invalid session identifier", 400);
      }
      const sess = await MentoringSession.findOne({
        _id: validated.sessionId,
        mentorId,
      }).lean();
      if (!sess) {
        return sendError(res, "Session not found in your mentor workspace", 404);
      }
      validSessionId = sess._id as mongoose.Types.ObjectId;
    }

    const feedback = await MentorFeedback.create({
      mentorId,
      teamId: new mongoose.Types.ObjectId(validated.teamId),
      sessionId: validSessionId,
      category: validated.category,
      rating: validated.rating,
      comments: validated.comments,
      improvements: validated.improvements || "",
    });

    await notifyTeamMembers(
      [new mongoose.Types.ObjectId(validated.teamId)],
      "update",
      `New Mentor Feedback (${validated.rating}/5)`,
      `${mentor.fullName} added feedback: ${validated.comments.slice(0, 100)}`
    );

    const feedbackTeam = await Team.findById(validated.teamId).lean();
    await triggerFeedbackReceivedEmails({
      teamId: validated.teamId,
      teamName: feedbackTeam?.name || "Assigned Team",
      feedbackId: feedback._id.toString(),
      reviewerName: mentor.fullName,
      reviewerRole: "Mentor",
      categoryLabel:
        validated.category === "session"
          ? "Session Feedback"
          : validated.category === "milestone"
          ? "Milestone Review"
          : "Team Feedback",
      ratingLabel: `${validated.rating} / 5`,
      comments: validated.comments,
      improvements: validated.improvements || "",
    });

    return sendSuccess(res, feedback, "Feedback submitted successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function getMentorAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;

    const [assignments, sessions, feedbacks] = await Promise.all([
      MentorAssignment.find({ mentorId }).lean(),
      MentoringSession.find({ mentorId }).sort({ scheduledAt: -1 }).lean(),
      MentorFeedback.find({ mentorId }).sort({ createdAt: -1 }).lean(),
    ]);

    const teamIds = assignments.map((a) => a.teamId);
    const teams = await Team.find({ _id: { $in: teamIds } }).lean();
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));

    const completedSessions = sessions.filter((s) => s.status === "completed");
    const upcomingSessions = sessions.filter((s) => s.status === "upcoming");
    const cancelledSessions = sessions.filter((s) => s.status === "cancelled");

    const totalMinutes = completedSessions.reduce(
      (sum, s) => sum + (s.durationMinutes || 0),
      0
    );
    const totalMentoringHours = Math.round((totalMinutes / 60) * 10) / 10;

    const avgRating =
      feedbacks.length > 0
        ? Math.round(
            (feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length) * 10
          ) / 10
        : 0;

    const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({
      rating: star,
      count: feedbacks.filter((f) => f.rating === star).length,
    }));

    const teamProgressOverview = assignments.map((a) => ({
      teamId: a.teamId.toString(),
      teamName: teamMap.get(a.teamId.toString())?.name || "Team",
      projectTitle: a.projectTitle,
      status: a.status,
      progressPercent: a.progressPercent,
      completedMilestones: a.milestones.filter((m) => m.status === "completed").length,
      totalMilestones: a.milestones.length,
      feedbackCount: feedbacks.filter(
        (f) => f.teamId.toString() === a.teamId.toString()
      ).length,
    }));

    const sessionHistory = sessions.map((s) => ({
      id: s._id.toString(),
      title: s.title,
      sessionType: s.sessionType,
      status: s.status,
      scheduledAt: s.scheduledAt,
      durationMinutes: s.durationMinutes,
      teamNames: s.teamIds.map((tid) => teamMap.get(tid.toString())?.name || "Team"),
    }));

    return sendSuccess(res, {
      overview: {
        totalSessionsConducted: completedSessions.length,
        totalMentoringHours,
        upcomingSessions: upcomingSessions.length,
        completedSessions: completedSessions.length,
        cancelledSessions: cancelledSessions.length,
        teamsMentored: assignments.length,
        totalFeedbackCount: feedbacks.length,
        averageRating: avgRating,
      },
      ratingDistribution,
      teamProgressOverview,
      sessionHistory,
    });
  } catch (err) {
    next(err);
  }
}

export async function sendMentorSessionReminder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid session ID", 400);
    }

    const session = await MentoringSession.findOne({ _id: id, mentorId });
    if (!session) {
      return sendError(res, "Session not found or access denied", 404);
    }

    if (session.status !== "upcoming") {
      return sendError(res, "Reminders can only be sent for upcoming sessions", 400);
    }

    session.reminderSent = true;
    await session.save();

    await notifyTeamMembers(
      session.teamIds,
      "reminder",
      `Session Reminder: ${session.title}`,
      `Reminder from ${mentor.fullName}: Your session is scheduled for ${new Date(
        session.scheduledAt
      ).toLocaleString()}. Join link: ${session.meetingLink}`
    );

    await triggerSessionUpdatedEmails({
      session,
      mentorName: mentor.fullName,
      isRescheduled: false,
      isReminder: true,
      dedupeScope: `reminder-${Date.now()}`,
    });

    return sendSuccess(res, session, "Session reminder sent successfully");
  } catch (err) {
    next(err);
  }
}

export async function getMentorTaskAssignments(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentorId = req.participant!._id as mongoose.Types.ObjectId;
    const { teamId } = req.query;

    const filter: any = { assignedByUserId: mentorId };
    if (teamId && typeof teamId === "string" && teamId !== "all" && mongoose.Types.ObjectId.isValid(teamId)) {
      filter.teamId = new mongoose.Types.ObjectId(teamId);
    }

    const [tasks, assignments] = await Promise.all([
      TaskAssignment.find(filter).sort({ dueDate: 1, createdAt: -1 }).lean(),
      MentorAssignment.find({ mentorId }).lean(),
    ]);

    const teamIds = assignments.map((a) => a.teamId);
    const teams = await Team.find({ _id: { $in: teamIds } }).lean();
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));

    return sendSuccess(
      res,
      tasks.map((t) => ({
        id: t._id.toString(),
        title: t.title,
        description: t.description,
        instructions: t.instructions,
        resourceUrl: t.resourceUrl,
        dueDate: t.dueDate,
        opportunityId: t.opportunityId,
        teamId: t.teamId?.toString() || "",
        teamName: t.teamId ? teamMap.get(t.teamId.toString())?.name || "Team" : "",
        assignedParticipantIds: (t.assignedParticipantIds || []).map((p) => p.toString()),
        status: t.status,
        cancelReason: t.cancelReason || "",
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      }))
    );
  } catch (err) {
    next(err);
  }
}

export async function createMentorTaskAssignment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const validated = createTaskAssignmentSchema.parse(req.body);

    const { teamIdSet } = await getMentorAssignedTeamIds(mentorId);

    if (validated.teamId) {
      if (!mongoose.Types.ObjectId.isValid(validated.teamId) || !teamIdSet.has(validated.teamId)) {
        return sendError(
          res,
          "You can only assign tasks to teams assigned to your mentor workspace",
          403
        );
      }
    }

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
      teamId: validated.teamId ? new mongoose.Types.ObjectId(validated.teamId) : undefined,
      assignedParticipantIds: participantObjectIds,
      assignedByUserId: mentorId,
      assignedByName: mentor.fullName,
      assignedByRole: "mentor",
      status: "active",
    });

    if (task.teamId) {
      await notifyTeamMembers(
        [task.teamId],
        "update",
        `New Assignment: ${task.title}`,
        `${mentor.fullName} assigned "${task.title}" due ${new Date(
          task.dueDate
        ).toLocaleString()}.`
      );
    }

    await triggerTaskAssignmentEmails({
      task,
      action: "created",
      dedupeScope: `created-${task._id.toString()}`,
    });

    return sendSuccess(res, task, "Assignment created and notifications sent", 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMentorTaskAssignment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid assignment ID", 400);
    }

    const task = await TaskAssignment.findOne({ _id: id, assignedByUserId: mentorId });
    if (!task) {
      return sendError(res, "Assignment not found or access denied", 404);
    }

    const validated = updateTaskAssignmentSchema.parse(req.body);
    const { teamIdSet } = await getMentorAssignedTeamIds(mentorId);

    const prevDueDate = new Date(task.dueDate);
    const prevTeam = task.teamId?.toString() || "";
    const prevParticipants = task.assignedParticipantIds.map((p) => p.toString()).join(",");

    let action: "updated" | "deadline_changed" | "cancelled" | "reassigned" = "updated";

    if (validated.teamId !== undefined && validated.teamId !== "") {
      if (!mongoose.Types.ObjectId.isValid(validated.teamId) || !teamIdSet.has(validated.teamId)) {
        return sendError(
          res,
          "You can only assign tasks to teams assigned to your mentor workspace",
          403
        );
      }
      task.teamId = new mongoose.Types.ObjectId(validated.teamId);
    }

    if (validated.title !== undefined) task.title = validated.title;
    if (validated.description !== undefined) task.description = validated.description;
    if (validated.instructions !== undefined) task.instructions = validated.instructions;
    if (validated.resourceUrl !== undefined) task.resourceUrl = validated.resourceUrl;
    if (validated.cancelReason !== undefined) task.cancelReason = validated.cancelReason;

    if (validated.dueDate !== undefined) {
      const nextDue = new Date(validated.dueDate);
      if (Number.isNaN(nextDue.getTime())) {
        return sendError(res, "Invalid deadline date/time", 400);
      }
      if (nextDue.getTime() !== prevDueDate.getTime()) {
        action = "deadline_changed";
      }
      task.dueDate = nextDue;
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

    if (task.teamId) {
      await notifyTeamMembers(
        [task.teamId],
        action === "deadline_changed" ? "reminder" : "update",
        action === "deadline_changed"
          ? `Assignment Deadline Changed: ${task.title}`
          : action === "cancelled"
          ? `Assignment Cancelled: ${task.title}`
          : `Assignment Updated: ${task.title}`,
        `${mentor.fullName} updated assignment "${task.title}" (Due: ${new Date(
          task.dueDate
        ).toLocaleString()}).`
      );
    }

    await triggerTaskAssignmentEmails({
      task,
      action,
      previousDeadline: action === "deadline_changed" ? prevDueDate : undefined,
    });

    return sendSuccess(res, task, "Assignment updated successfully");
  } catch (err) {
    next(err);
  }
}

export async function cancelMentorTaskAssignment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const mentor = req.participant!;
    const mentorId = mentor._id as mongoose.Types.ObjectId;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid assignment ID", 400);
    }

    const task = await TaskAssignment.findOne({ _id: id, assignedByUserId: mentorId });
    if (!task) {
      return sendError(res, "Assignment not found or access denied", 404);
    }

    const reason = String(req.body?.reason || "Cancelled by mentor").trim();
    task.status = "cancelled";
    task.cancelReason = reason;
    await task.save();

    if (task.teamId) {
      await notifyTeamMembers(
        [task.teamId],
        "update",
        `Assignment Cancelled: ${task.title}`,
        `${mentor.fullName} cancelled assignment "${task.title}" (${reason}).`
      );
    }

    await triggerTaskAssignmentEmails({
      task,
      action: "cancelled",
      updateSummary: reason,
    });

    return sendSuccess(res, task, "Assignment cancelled successfully");
  } catch (err) {
    next(err);
  }
}
