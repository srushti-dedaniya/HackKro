import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Submission } from "../models/submission.model";
import { Opportunity } from "../models/opportunity.model";
import { Notification } from "../models/notification.model";
import { Team } from "../models/team.model";
import { createSubmissionSchema } from "../validators/auth.validator";
import { sendSuccess, sendError } from "../utils/response";

export async function createSubmission(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const validated = createSubmissionSchema.parse(req.body);

    const opportunity = await Opportunity.findById(validated.opportunityId);
    if (!opportunity) {
      return sendError(res, "Opportunity not found", 404);
    }

    // Link team automatically if participant is a member of a team for this event
    const team = await Team.findOne({
      opportunityId: opportunity._id,
      "members.email": participant.email,
    });

    const newSub = await Submission.create({
      opportunityId: opportunity._id,
      opportunityTitle: opportunity.title,
      round: validated.round,
      participantId: participant._id,
      teamId: team ? team._id.toString() : undefined,
      type: validated.type,
      value: validated.value.trim(),
      notes: validated.notes?.trim() || "",
      status: "submitted",
      feedback: "",
      submittedAt: new Date(),
    });

    await Notification.create({
      participantId: participant._id,
      type: "round",
      title: "Deliverable Submitted",
      message: `Your project deliverable for ${opportunity.title} (${validated.round}) has been recorded.`,
    });

    return sendSuccess(res, newSub, "Project deliverable submitted successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function getMySubmissions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const submissions = await Submission.find({
      participantId: participant._id,
    }).sort({ submittedAt: -1 });

    return sendSuccess(res, submissions);
  } catch (err) {
    next(err);
  }
}

export async function getSubmissionById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const participant = req.participant!;
    const { id } = req.params;

    const submission = await Submission.findOne({
      _id: id,
      participantId: participant._id,
    });

    if (!submission) {
      return sendError(res, "Submission record not found", 404);
    }

    return sendSuccess(res, submission);
  } catch (err) {
    next(err);
  }
}
