import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ENV } from "../config/env";
import { Participant, IParticipant } from "../models/participant.model";
import { sendError } from "../utils/response";

export type UserRole =
  | "participant"
  | "judge"
  | "placement_officer"
  | "mentor"
  | "admin";

export interface AuthenticatedRequest extends Request {
  participant?: IParticipant;
}

async function verifyAndAttachUser(
  req: AuthenticatedRequest,
  res: Response,
  allowedRoles: UserRole[]
): Promise<IParticipant | null> {
  let token = req.cookies?.token;

  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    sendError(
      res,
      "Authentication required. Please sign in to access this resource.",
      401
    );
    return null;
  }

  const decoded = jwt.verify(token, ENV.JWT_SECRET) as {
    id: string;
    email: string;
    role: string;
  };

  if (!allowedRoles.includes(decoded.role as UserRole)) {
    sendError(
      res,
      `Unauthorized role: Access restricted to ${allowedRoles.join(" or ")} accounts.`,
      403
    );
    return null;
  }

  const user = await Participant.findById(decoded.id);
  if (!user) {
    sendError(res, "User account not found.", 401);
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    sendError(
      res,
      `Unauthorized role: Access restricted to ${allowedRoles.join(" or ")} accounts.`,
      403
    );
    return null;
  }

  req.participant = user;
  return user;
}

export async function requireParticipantAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, ["participant"]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}

export async function requireJudgeAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, ["judge"]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}

export async function requirePlacementOfficerAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, ["placement_officer"]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}

export async function requireMentorAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, ["mentor"]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, ["admin"]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}

export async function requireAnyAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await verifyAndAttachUser(req, res, [
      "participant",
      "judge",
      "placement_officer",
      "mentor",
      "admin",
    ]);
    if (user) next();
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, "Session expired. Please log in again.", 401);
    }
    return sendError(res, "Invalid authentication credentials.", 401);
  }
}
