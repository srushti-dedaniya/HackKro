import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Team } from "../models/team.model";
import { TaskAssignment } from "../models/task-assignment.model";
import { updateProfileSchema } from "../validators/auth.validator";
import { sendSuccess, sendError } from "../utils/response";

export async function getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const participant = req.participant!;
    const profile = participant.toObject();
    delete (profile as any).passwordHash;

    return sendSuccess(res, profile);
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const validated = updateProfileSchema.parse(req.body);
    const participant = req.participant!;

    if (validated.fullName !== undefined) participant.fullName = validated.fullName;
    if (validated.phone !== undefined) participant.phone = validated.phone;
    if (validated.college !== undefined) participant.college = validated.college;
    if (validated.course !== undefined) participant.course = validated.course;
    if (validated.graduationYear !== undefined) participant.graduationYear = validated.graduationYear;
    if (validated.bio !== undefined) participant.bio = validated.bio;
    if (validated.skills !== undefined) participant.skills = validated.skills;
    if (validated.resumeUrl !== undefined) participant.resumeUrl = validated.resumeUrl;
    if (validated.links !== undefined) {
      participant.links = {
        ...participant.links,
        ...validated.links,
      };
    }
    if (validated.emailPreferences !== undefined) {
      const current = participant.emailPreferences || {
        sessions: true,
        assignments: true,
        teamUpdates: true,
        announcements: true,
        feedback: true,
      };
      participant.emailPreferences = {
        sessions: validated.emailPreferences.sessions ?? current.sessions ?? true,
        assignments: validated.emailPreferences.assignments ?? current.assignments ?? true,
        teamUpdates: validated.emailPreferences.teamUpdates ?? current.teamUpdates ?? true,
        announcements:
          validated.emailPreferences.announcements ?? current.announcements ?? true,
        feedback: validated.emailPreferences.feedback ?? current.feedback ?? true,
      };
    }

    await participant.save();

    const updated = participant.toObject();
    delete (updated as any).passwordHash;

    return sendSuccess(res, updated, "Profile credentials updated successfully");
  } catch (err) {
    next(err);
  }
}

export async function getMyAssignedTasks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const teams = await Team.find({
      $or: [
        { leaderId: participant._id },
        { "members.participantId": participant._id },
        { "members.email": participant.email },
      ],
    })
      .select("_id name opportunityTitle")
      .lean();

    const teamIds = teams.map((t) => t._id);
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));

    const tasks = await TaskAssignment.find({
      $or: [
        { assignedParticipantIds: participant._id },
        ...(teamIds.length > 0 ? [{ teamId: { $in: teamIds } }] : []),
      ],
    })
      .sort({ dueDate: 1, createdAt: -1 })
      .lean();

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
        assignedByName: t.assignedByName,
        assignedByRole: t.assignedByRole,
        status: t.status,
        cancelReason: t.cancelReason || "",
        createdAt: t.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
}
