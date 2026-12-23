import { z } from "zod";

export const signupSchema = z
  .object({
    role: z
      .enum(["participant", "judge", "placement_officer", "mentor"])
      .default("participant"),
    fullName: z.string().min(2, "Full name must be at least 2 characters").trim(),
    email: z.string().email("Please provide a valid email address").toLowerCase().trim(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().optional(),
    college: z.string().trim().optional().default(""),
    course: z.string().trim().optional().default(""),
    graduationYear: z.string().trim().optional().default(""),
    designation: z.string().trim().optional().default(""),
    organization: z.string().trim().optional().default(""),
    phone: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.confirmPassword !== undefined && data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Password and Confirm Password must match",
        path: ["confirmPassword"],
      });
    }
    if (data.role === "participant") {
      if (!data.college || data.college.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "College name must be at least 2 characters",
          path: ["college"],
        });
      }
      if (!data.course || data.course.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Course / Branch is required",
          path: ["course"],
        });
      }
      if (!data.graduationYear || data.graduationYear.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Graduation year is required",
          path: ["graduationYear"],
        });
      }
    } else if (
      data.role === "judge" ||
      data.role === "placement_officer" ||
      data.role === "mentor"
    ) {
      if (!data.designation || data.designation.length < 2) {
        const rolePlural =
          data.role === "judge"
            ? "judges"
            : data.role === "mentor"
            ? "mentors"
            : "placement officers";
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Designation / Role title is required for ${rolePlural}`,
          path: ["designation"],
        });
      }
      if (!data.organization || data.organization.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Organization / College cell name is required`,
          path: ["organization"],
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z.string().email("Please provide a valid email address").toLowerCase().trim(),
  password: z.string().min(1, "Password is required"),
  role: z
    .enum(["participant", "judge", "placement_officer", "mentor", "admin"])
    .optional(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").trim().optional(),
  phone: z.string().optional(),
  college: z.string().optional(),
  course: z.string().optional(),
  graduationYear: z.string().optional(),
  bio: z.string().max(500, "Bio too long").optional(),
  skills: z.array(z.string()).optional(),
  resumeUrl: z.string().optional(),
  links: z
    .object({
      github: z.string().optional(),
      linkedin: z.string().optional(),
      portfolio: z.string().optional(),
    })
    .optional(),
  emailPreferences: z
    .object({
      sessions: z.boolean().optional(),
      assignments: z.boolean().optional(),
      teamUpdates: z.boolean().optional(),
      announcements: z.boolean().optional(),
      feedback: z.boolean().optional(),
    })
    .optional(),
});

export const registerOpportunitySchema = z.object({
  opportunityId: z.string().min(1, "Opportunity ID is required"),
  participationType: z.enum(["solo", "team"]).default("solo"),
  teamName: z.string().optional(),
  inviteCode: z.string().optional(),
});

export const createTeamSchema = z.object({
  opportunityId: z.string().min(1, "Opportunity ID is required"),
  name: z.string().min(3, "Team name must be at least 3 characters").trim(),
});

export const joinTeamSchema = z.object({
  code: z.string().min(4, "Team code must be at least 4 characters").trim().toUpperCase(),
});

export const createSubmissionSchema = z.object({
  opportunityId: z.string().min(1, "Opportunity ID is required"),
  round: z.string().min(1, "Round name is required"),
  type: z.enum(["link", "file"]).default("link"),
  value: z.string().url("Please provide a valid URL for your deliverable").trim(),
  notes: z.string().optional(),
});
