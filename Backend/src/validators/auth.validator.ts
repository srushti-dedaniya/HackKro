import { z } from "zod";

export const signupSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").trim(),
  email: z.string().email("Please provide a valid email address").toLowerCase().trim(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().optional(),
  college: z.string().min(2, "College name must be at least 2 characters").trim(),
  course: z.string().min(2, "Course / Branch is required").trim(),
  graduationYear: z.string().min(2, "Graduation year is required").trim(),
  phone: z.string().optional(),
}).refine(
  (data) => !data.confirmPassword || data.password === data.confirmPassword,
  {
    message: "Password and Confirm Password must match",
    path: ["confirmPassword"],
  }
);

export const loginSchema = z.object({
  email: z.string().email("Please provide a valid email address").toLowerCase().trim(),
  password: z.string().min(1, "Password is required"),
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
