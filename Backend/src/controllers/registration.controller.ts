import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Registration } from "../models/registration.model";
import { Opportunity } from "../models/opportunity.model";
import { Team } from "../models/team.model";
import { Notification } from "../models/notification.model";
import { registerOpportunitySchema } from "../validators/auth.validator";
import { sendSuccess, sendError } from "../utils/response";

export async function registerForOpportunity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const validated = registerOpportunitySchema.parse(req.body);

    const opportunity = await Opportunity.findById(validated.opportunityId);
    if (!opportunity) {
      return sendError(res, "Opportunity not found", 404);
    }

    // 1. Prevent duplicate active registration
    const existing = await Registration.findOne({
      opportunityId: opportunity._id,
      email: participant.email,
      status: { $ne: "cancelled" },
    });

    if (existing) {
      return sendError(
        res,
        `You are already registered for this competition with Pass ID: ${existing.registrationId}`,
        409,
        { registrationId: existing.registrationId }
      );
    }

    // 2. Validate team rules if team requested
    let teamId: string | undefined = undefined;
    let teamName: string | undefined = undefined;

    if (validated.participationType === "team") {
      if (validated.teamName) {
        // Create new team
        const code = `HK-${validated.teamName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;
        const newTeam = await Team.create({
          name: validated.teamName.trim(),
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
        teamId = newTeam._id.toString();
        teamName = newTeam.name;
      } else if (validated.inviteCode) {
        // Join existing team
        const cleanCode = validated.inviteCode.trim().toUpperCase();
        const foundTeam = await Team.findOne({
          code: cleanCode,
          opportunityId: opportunity._id,
        });

        if (!foundTeam) {
          return sendError(res, "Invalid team code for this competition", 400);
        }

        if (foundTeam.members.length >= foundTeam.maxSize) {
          return sendError(res, "This team has already reached maximum capacity", 400);
        }

        foundTeam.members.push({
          participantId: participant._id,
          name: participant.fullName,
          email: participant.email,
          role: "member",
          joinedAt: new Date(),
        });
        await foundTeam.save();
        teamId = foundTeam._id.toString();
        teamName = foundTeam.name;
      }
    }

    // 3. Generate unique pass ID using official HackKro format
    const prefix = opportunity.title
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 4)
      .toUpperCase();
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const registrationId = `HK-${prefix || "EVT"}-${randomDigits}`;

    const newRegistration = await Registration.create({
      opportunityId: opportunity._id,
      eventId: opportunity._id,
      eventTitle: opportunity.title,
      registrationId,
      participantId: participant._id,
      name: participant.fullName,
      email: participant.email,
      phone: participant.phone || "+91 98765 43210",
      college: participant.college || "University",
      graduationYear: participant.graduationYear || "",
      branch: participant.course || "",
      participationType: validated.participationType,
      teamId,
      teamName,
      currentRound: 0,
      roundStatuses: opportunity.rounds.map((_, i) => (i === 0 ? "upcoming" : "upcoming")),
      status: "registered",
      registeredAt: new Date(),
    });

    // Create notification
    await Notification.create({
      participantId: participant._id,
      type: "registration",
      title: `Registration Confirmed: ${opportunity.title}`,
      message: `Your registration is confirmed! Official Pass ID: ${registrationId}.`,
    });

    return sendSuccess(
      res,
      {
        registration: newRegistration,
        registrationId,
      },
      "Registration successful! Your digital pass has been issued.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function getMyRegistrations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const registrations = await Registration.find({
      participantId: participant._id,
      status: { $ne: "cancelled" },
    }).sort({ registeredAt: -1 });

    // Populate opportunity detail for each registration
    const oppIds = registrations.map((r) => r.opportunityId);
    const opportunities = await Opportunity.find({ _id: { $in: oppIds } });
    const oppMap = new Map(opportunities.map((o) => [o._id.toString(), o]));

    const populated = registrations.map((r) => {
      const obj: any = r.toObject();
      obj.opportunity = oppMap.get(r.opportunityId);
      return obj;
    });

    return sendSuccess(res, populated);
  } catch (err) {
    next(err);
  }
}

export async function getRegistrationById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const { id } = req.params;

    const registration = await Registration.findOne({
      $or: [{ _id: id }, { registrationId: id }],
      participantId: participant._id,
    });

    if (!registration) {
      return sendError(res, "Registration record not found", 404);
    }

    const opportunity = await Opportunity.findById(registration.opportunityId);
    const resData: any = registration.toObject();
    resData.opportunity = opportunity;

    return sendSuccess(res, resData);
  } catch (err) {
    next(err);
  }
}

export async function cancelRegistration(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const { id } = req.params;

    const registration = await Registration.findOne({
      _id: id,
      participantId: participant._id,
    });

    if (!registration) {
      return sendError(res, "Registration record not found", 404);
    }

    registration.status = "cancelled";
    await registration.save();

    return sendSuccess(res, registration, "Registration cancelled successfully");
  } catch (err) {
    next(err);
  }
}
