import { z } from "zod";

export const profileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").optional().or(z.literal("")),
  college: z.string().min(2, "College name is required").optional().or(z.literal("")),
  course: z.string().optional().or(z.literal("")),
  year: z.string().optional().or(z.literal("")),
  bio: z.string().max(300, "Bio cannot exceed 300 characters").optional().or(z.literal("")),
  skills: z.array(z.string()).min(1, "Add at least one skill"),
  resumeUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  github: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  linkedin: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  portfolio: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const createTeamSchema = z.object({
  opportunityId: z.string().min(1, "Please select an opportunity"),
  name: z.string().min(3, "Team name must be at least 3 characters").max(30, "Team name too long"),
});

export type CreateTeamFormValues = z.infer<typeof createTeamSchema>;

export const joinTeamSchema = z.object({
  code: z
    .string()
    .min(5, "Invite code must be at least 5 characters")
    .regex(/^HK-[A-Z0-9-]+$/i, "Invalid team code format (e.g. HK-BYTM-42)"),
});

export type JoinTeamFormValues = z.infer<typeof joinTeamSchema>;

export const submissionSchema = z.object({
  opportunityId: z.string().min(1, "Opportunity is required"),
  round: z.string().min(1, "Round name is required"),
  type: z.enum(["link", "file"]),
  value: z.string().url("Please enter a valid URL (e.g. GitHub repo, Figma, or Google Drive link)"),
  notes: z.string().optional(),
});

export type SubmissionFormValues = z.infer<typeof submissionSchema>;

