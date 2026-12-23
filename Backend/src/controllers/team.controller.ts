import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Team } from "../models/team.model";
import { Invitation } from "../models/invitation.model";
import { Opportunity } from "../models/opportunity.model";
import { Notification } from "../models/notification.model";
import { triggerTeamMemberJoinedEmails } from "../services/notification-events.service";
import { createTeamSchema, joinTeamSchema } from "../validators/auth.validator";
import { sendSuccess, sendError } from "../utils/response";

export async function createTeam(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const participant = req.participant!;
    const validated = createTeamSchema.parse(req.body);

    const opportunity = await Opportunity.findById(validated.opportunityId);
    if (!opportunity) {
      return sendError(res, "Opportunity not found", 404);
    }

    const code = `HK-${validated.name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;

    const newTeam = await Team.create({
      name: validated.name.trim(),
      opportunityId: opportunity._id,
      opportunityTitle: opportunity.title,
      code,
      maxSize: opportunity.teamSize?.max || 4,
      leaderId: participant._id,
      members: [
        {
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          role: "leader",
          joinedAt: new Date(),
        },
      ],
    });

    return sendSuccess(res, newTeam, "Team created successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function getMyTeams(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const participant = req.participant!;
    const teams = await Team.find({
      $or: [
        { leaderId: participant._id },
        { "members.participantId": participant._id },
        { "members.email": participant.email },
      ],
    }).sort({ createdAt: -1 });

    return sendSuccess(res, teams);
  } catch (err) {
    next(err);
  }
}

export async function getTeamById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const team = await Team.findById(id);

    if (!team) {
      return sendError(res, "Team not found", 404);
    }

    return sendSuccess(res, team);
  } catch (err) {
    next(err);
  }
}

export async function joinTeam(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const participant = req.participant!;
    const validated = joinTeamSchema.parse(req.body);

    const team = await Team.findOne({ code: validated.code });
    if (!team) {
      return sendError(res, "No team found matching this invite code", 404);
    }

    const alreadyMember = team.members.some(
      (m) =>
        (m.participantId && m.participantId.toString() === participant._id.toString()) ||
        m.email.toLowerCase() === participant.email.toLowerCase()
    );

    if (alreadyMember) {
      return sendError(res, "You are already a member of this team", 400);
    }

    if (team.members.length >= team.maxSize) {
      return sendError(res, "This team has already reached its maximum capacity", 400);
    }

    team.members.push({
      participantId: participant._id,
      name: participant.fullName,
      email: participant.email,
      role: "member",
      joinedAt: new Date(),
    });
    await team.save();

    await Notification.create({
      participantId: participant._id,
      type: "registration",
      title: "Team Joined",
      message: `You successfully joined team ${team.name} for ${team.opportunityTitle}!`,
    });

    await triggerTeamMemberJoinedEmails({
      teamId: team._id as any,
      joinedMemberName: participant.fullName,
      joinedMemberEmail: participant.email,
    });

    return sendSuccess(res, team, "Joined team successfully");
  } catch (err) {
    next(err);
  }
}

export async function getMyInvitations(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const participant = req.participant!;
    const invitations = await Invitation.find({
      $or: [{ toEmail: participant.email }, { toParticipantId: participant._id }],
      status: "pending",
    }).sort({ createdAt: -1 });

    return sendSuccess(res, invitations);
  } catch (err) {
    next(err);
  }
}

export async function respondToInvitation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const { id } = req.params;
    const { accept } = req.body;

    const invitation = await Invitation.findById(id);
    if (!invitation) {
      return sendError(res, "Invitation not found", 404);
    }

    invitation.status = accept ? "accepted" : "declined";
    await invitation.save();

    if (accept) {
      const team = await Team.findById(invitation.teamId);
      if (team && team.members.length < team.maxSize) {
        team.members.push({
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          role: "member",
          joinedAt: new Date(),
        });
        await team.save();

        await triggerTeamMemberJoinedEmails({
          teamId: team._id as any,
          joinedMemberName: participant.fullName,
          joinedMemberEmail: participant.email,
        });
      }

      await Notification.create({
        participantId: participant._id,
        type: "registration",
        title: "Team Invitation Accepted",
        message: `You joined team ${invitation.teamName} for ${invitation.opportunityTitle}!`,
      });
    }

    return sendSuccess(
      res,
      invitation,
      accept ? "Invitation accepted!" : "Invitation declined."
    );
  } catch (err) {
    next(err);
  }
}
