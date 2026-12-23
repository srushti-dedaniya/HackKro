import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Participant } from "../models/participant.model";
import { JudgeAssignment } from "../models/judge-assignment.model";
import { Team } from "../models/team.model";
import { MentorAssignment } from "../models/mentor-assignment.model";
import { triggerMentorAssignedToTeamEmails } from "../services/notification-events.service";
import { ENV } from "../config/env";
import { signupSchema, loginSchema } from "../validators/auth.validator";
import { sendSuccess, sendError } from "../utils/response";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

function generateToken(
  participantId: string,
  email: string,
  role: "participant" | "judge" | "placement_officer" | "mentor" | "admin"
) {
  return jwt.sign(
    { id: participantId, email, role },
    ENV.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function setAuthCookie(res: Response, token: string) {
  const isProduction = ENV.NODE_ENV === "production";
  res.cookie("token", token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
    domain: ENV.COOKIE_DOMAIN || undefined,
  });
}

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = signupSchema.parse(req.body);

    const existing = await Participant.findOne({ email: validated.email.toLowerCase() });
    if (existing) {
      return sendError(
        res,
        "An account with this email address already exists. Please sign in instead.",
        409
      );
    }

    const passwordHash = await bcrypt.hash(validated.password, 10);
    const assignedRole = validated.role; // only "participant" | "judge" | "placement_officer" | "mentor"
    const roleBadge =
      assignedRole === "judge"
        ? ["Verified Judge"]
        : assignedRole === "placement_officer"
        ? ["Placement Officer"]
        : assignedRole === "mentor"
        ? ["Verified Mentor"]
        : ["Student Hacker"];

    const participant = await Participant.create({
      email: validated.email.toLowerCase(),
      passwordHash,
      fullName: validated.fullName,
      phone: validated.phone || "",
      college: validated.college || "",
      course: validated.course || "",
      graduationYear: validated.graduationYear || "",
      designation: validated.designation || "",
      organization: validated.organization || "",
      role: assignedRole,
      ...(assignedRole === "mentor"
        ? {
            expertiseAreas: ["System Architecture", "Full-Stack Web"],
            experienceYears: 3,
            availabilityStatus: "Available" as const,
            availabilitySlots: [
              { day: "Tue & Thu", timeRange: "6:00 PM - 8:00 PM IST" },
            ],
          }
        : {}),
      points: assignedRole === "participant" ? 120 : 0,
      badges: roleBadge,
    });

    if (assignedRole === "judge") {
      // Development baseline assignments (until Organizer dashboard creates assignments dynamically)
      const now = Date.now();
      await JudgeAssignment.create([
        {
          judgeId: participant._id,
          opportunityId: "op1",
          round: "Idea & PPT Abstract Submission",
          evaluationDeadline: new Date(now + 6 * 24 * 60 * 60 * 1000),
          status: "active",
          assignedBy: "HackKro Development Auto-Assignment",
        },
        {
          judgeId: participant._id,
          opportunityId: "op6",
          round: "Mid-Sprint Milestone Review",
          evaluationDeadline: new Date(now + 2 * 24 * 60 * 60 * 1000),
          status: "active",
          assignedBy: "HackKro Development Auto-Assignment",
        },
      ]);
    }

    if (assignedRole === "mentor") {
      const sampleTeam = await Team.findOne({ opportunityId: "op6" });
      if (sampleTeam) {
        await MentorAssignment.create({
          mentorId: participant._id,
          teamId: sampleTeam._id,
          opportunityId: sampleTeam.opportunityId,
          projectTitle: "FinTech Ledger & API Gateway",
          projectDescription:
            "Real-time webhook reconciliation & developer portal for Hackathon sprint.",
          status: "On Track",
          progressPercent: 50,
          milestones: [
            {
              id: "m1",
              title: "Architecture & Problem Definition",
              description: "Define core API contracts and database schemas.",
              status: "completed",
              completedAt: new Date(),
            },
            {
              id: "m2",
              title: "Core Prototype & API Integration",
              description: "Complete working endpoints and frontend dashboard.",
              status: "in_progress",
              dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
            },
          ],
          updates: [
            {
              id: "u1",
              authorName: sampleTeam.members[0]?.name || "Team Lead",
              authorRole: "team",
              message: "Completed initial schema design and started dashboard integration.",
              createdAt: new Date(),
            },
          ],
          assignedBy: "HackKro Development Auto-Assignment",
        });

        await triggerMentorAssignedToTeamEmails({
          mentorId: participant._id as any,
          teamId: sampleTeam._id as any,
          projectTitle: "FinTech Ledger & API Gateway",
          assignedBy: "HackKro Platform",
        });
      }
    }

    const profileData = participant.toObject();
    delete (profileData as any).passwordHash;

    const roleLabel =
      assignedRole === "judge"
        ? "Judge"
        : assignedRole === "placement_officer"
        ? "Placement Officer"
        : assignedRole === "mentor"
        ? "Mentor"
        : "Participant";

    // Requirement: After successful registration, redirect to Login page without auto-login
    return sendSuccess(
      res,
      { participant: profileData },
      `${roleLabel} account registered successfully. Please sign in with your credentials.`,
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = loginSchema.parse(req.body);

    const participant = await Participant.findOne({ email: validated.email.toLowerCase() });
    if (!participant) {
      return sendError(res, "Invalid email address or password.", 401);
    }

    const isMatch = await participant.comparePassword(validated.password);
    if (!isMatch) {
      return sendError(res, "Invalid email address or password.", 401);
    }

    const role = participant.role || "participant";
    if (validated.role && validated.role !== role) {
      const actualLabel =
        role === "judge"
          ? "Judge"
          : role === "placement_officer"
          ? "Placement Officer"
          : role === "mentor"
          ? "Mentor"
          : role === "admin"
          ? "Admin"
          : "Participant";
      return sendError(
        res,
        `This account is registered as a ${actualLabel}. Please switch to the ${actualLabel} option to sign in.`,
        403
      );
    }
    const token = generateToken(participant._id.toString(), participant.email, role);
    setAuthCookie(res, token);

    const profileData = participant.toObject();
    delete (profileData as any).passwordHash;

    return sendSuccess(
      res,
      { participant: profileData, token },
      "Logged in successfully"
    );
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie("token", {
    path: "/",
    domain: ENV.COOKIE_DOMAIN || undefined,
  });
  return sendSuccess(res, null, "Logged out successfully");
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  if (!req.participant) {
    return sendError(res, "Not authenticated", 401);
  }

  const profileData = req.participant.toObject();
  delete (profileData as any).passwordHash;

  return sendSuccess(res, { participant: profileData });
}
