import { z } from "zod";

export const createDriveSchema = z.object({
  companyName: z.string().min(2, "Company name must be at least 2 characters").trim(),
  jobTitle: z.string().min(2, "Job title / role must be at least 2 characters").trim(),
  jobDescription: z.string().min(10, "Job description must be at least 10 characters").trim(),
  jobLocation: z.string().min(2, "Job location is required").trim(),
  requiredSkills: z.array(z.string().trim().min(1)).default([]),
  eligibilityCriteria: z.string().min(3, "Eligibility criteria is required").trim(),
  eligibleBranches: z.array(z.string().trim().min(1)).min(1, "Select at least one eligible branch"),
  minCgpa: z.coerce.number().min(0, "Minimum CGPA cannot be negative").max(10, "Minimum CGPA cannot exceed 10"),
  graduationYear: z.string().min(2, "Graduation year is required").trim(),
  packageCtc: z.string().min(2, "Package / CTC is required").trim(),
  applicationDeadline: z.string().min(1, "Application deadline is required"),
  driveDate: z.string().min(1, "Drive date is required"),
  vacancies: z.coerce.number().int().min(1, "Vacancies must be at least 1"),
  status: z.enum(["Active", "Closed", "Upcoming"]).default("Active"),
});

export const updateDriveSchema = createDriveSchema.partial();

export const createApplicationSchema = z.object({
  driveId: z.string().min(1, "Placement drive ID is required"),
  studentId: z.string().min(1, "Student ID is required"),
  notes: z.string().max(1000).optional().default(""),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(["Applied", "Shortlisted", "Interview", "Selected", "Rejected"]),
  notes: z.string().max(1000).optional(),
});
