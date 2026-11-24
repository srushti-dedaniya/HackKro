import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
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

    await participant.save();

    const updated = participant.toObject();
    delete (updated as any).passwordHash;

    return sendSuccess(res, updated, "Profile credentials updated successfully");
  } catch (err) {
    next(err);
  }
}
