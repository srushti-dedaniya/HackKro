import { z } from "zod";

export const updateMentorProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").trim().optional(),
  phone: z.string().trim().optional(),
  designation: z.string().trim().optional(),
  organization: z.string().trim().optional(),
  bio: z.string().max(600, "Bio cannot exceed 600 characters").trim().optional(),
  expertiseAreas: z.array(z.string().trim().min(1)).optional(),
  skills: z.array(z.string().trim().min(1)).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  availabilityStatus: z.enum(["Available", "Busy", "Offline"]).optional(),
  availabilitySlots: z
    .array(
      z.object({
        day: z.string().min(1, "Day is required").trim(),
        timeRange: z.string().min(1, "Time range is required").trim(),
      })
    )
    .optional(),
  links: z
    .object({
      github: z.string().trim().optional(),
      linkedin: z.string().trim().optional(),
      portfolio: z.string().trim().optional(),
    })
    .optional(),
});

export const updateTeamProgressSchema = z.object({
  status: z.enum(["On Track", "Needs Attention", "At Risk", "Completed"]).optional(),
  progressPercent: z.number().min(0).max(100).optional(),
  milestones: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(2, "Milestone title is required").trim(),
        description: z.string().trim().optional().default(""),
        status: z.enum(["pending", "in_progress", "completed"]),
        dueDate: z.string().optional(),
      })
    )
    .optional(),
  newUpdateMessage: z.string().min(2, "Update note too short").trim().optional(),
});

export const createSessionSchema = z
  .object({
    sessionType: z.enum(["one_to_one", "group"]).default("one_to_one"),
    teamIds: z.array(z.string().min(1)).min(1, "Select at least one assigned team"),
    title: z.string().min(3, "Session title must be at least 3 characters").trim(),
    description: z.string().trim().optional().default(""),
    scheduledAt: z.string().min(1, "Session date and time are required"),
    durationMinutes: z.number().min(15).max(240).default(45),
    meetingLink: z
      .string()
      .url("Please enter a valid meeting URL (e.g., https://meet.google.com/...)")
      .trim(),
    sendReminder: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.sessionType === "one_to_one" && data.teamIds.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "One-to-one sessions must select exactly one team",
        path: ["teamIds"],
      });
    }
    const dt = new Date(data.scheduledAt);
    if (Number.isNaN(dt.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid scheduled date and time",
        path: ["scheduledAt"],
      });
    }
  });

export const updateSessionSchema = z.object({
  sessionType: z.enum(["one_to_one", "group"]).optional(),
  teamIds: z.array(z.string().min(1)).min(1).optional(),
  title: z.string().min(3).trim().optional(),
  description: z.string().trim().optional(),
  scheduledAt: z.string().optional(),
  durationMinutes: z.number().min(15).max(240).optional(),
  meetingLink: z.string().url("Please enter a valid meeting URL").trim().optional(),
  status: z.enum(["upcoming", "completed", "cancelled"]).optional(),
});

export const cancelSessionSchema = z.object({
  reason: z.string().trim().optional().default("Cancelled by mentor"),
});

export const sendMentorMessageSchema = z
  .object({
    messageType: z.enum(["reply", "resource"]).default("reply"),
    content: z.string().min(1, "Message content cannot be empty").trim(),
    resourceTitle: z.string().trim().optional(),
    resourceUrl: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.resourceUrl && data.resourceUrl.length > 0) {
      try {
        const parsed = new URL(data.resourceUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Resource URL must start with http:// or https://",
            path: ["resourceUrl"],
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please provide a valid resource URL",
          path: ["resourceUrl"],
        });
      }
    }
  });

export const createFeedbackSchema = z.object({
  teamId: z.string().min(1, "Please select a team"),
  sessionId: z.string().optional(),
  category: z.enum(["team", "session", "milestone"]).default("team"),
  rating: z.number().min(1, "Rating must be 1 to 5").max(5, "Rating must be 1 to 5"),
  comments: z.string().min(5, "Comments must be at least 5 characters").trim(),
  improvements: z.string().trim().optional().default(""),
});

export const createTaskAssignmentSchema = z
  .object({
    title: z.string().min(3, "Assignment title must be at least 3 characters").trim(),
    description: z.string().trim().optional().default(""),
    instructions: z.string().trim().optional().default(""),
    resourceUrl: z.string().trim().optional().default(""),
    dueDate: z.string().min(1, "Submission deadline is required"),
    opportunityId: z.string().trim().optional().default(""),
    teamId: z.string().trim().optional(),
    assignedParticipantIds: z.array(z.string().min(1)).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (!data.teamId && (!data.assignedParticipantIds || data.assignedParticipantIds.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select either an assigned team or one or more participants",
        path: ["teamId"],
      });
    }
    const dt = new Date(data.dueDate);
    if (Number.isNaN(dt.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please provide a valid submission deadline date/time",
        path: ["dueDate"],
      });
    }
    if (data.resourceUrl && data.resourceUrl.length > 0) {
      try {
        const parsed = new URL(data.resourceUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Resource link must start with http:// or https://",
            path: ["resourceUrl"],
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a valid URL for the attachment/resource link",
          path: ["resourceUrl"],
        });
      }
    }
  });

export const updateTaskAssignmentSchema = z.object({
  title: z.string().min(3).trim().optional(),
  description: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
  resourceUrl: z.string().trim().optional(),
  dueDate: z.string().optional(),
  teamId: z.string().trim().optional(),
  assignedParticipantIds: z.array(z.string().min(1)).optional(),
  status: z.enum(["active", "completed", "cancelled"]).optional(),
  cancelReason: z.string().trim().optional(),
});
