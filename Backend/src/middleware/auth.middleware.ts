import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ENV } from "../config/env";
import { Participant, IParticipant } from "../models/participant.model";
import { sendError } from "../utils/response";

export interface AuthenticatedRequest extends Request {
  participant?: IParticipant;
}

export async function requireParticipantAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return sendError(
        res,
        "Authentication required. Please sign in to access your participant dashboard.",
        401
      );
    }

    const decoded = jwt.verify(token, ENV.JWT_SECRET) as {
      id: string;
      email: string;
      role: string;
    };

    if (decoded.role !== "participant") {
      return sendError(
        res,
        "Unauthorized role: Access restricted to student participants.",
        403
      );
    }

    const participant = await Participant.findById(decoded.id);
    if (!participant) {
      return sendError(res, "Participant account not found.", 401);
    }

    req.participant = participant;
    next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}
