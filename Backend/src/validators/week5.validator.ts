import { z } from "zod";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Please provide a valid URL starting with http:// or https://" }
  );

const requiredHttpUrl = z
  .string()
  .trim()
  .min(1, "Website URL is required")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Website must be a valid URL starting with http:// or https://" }
  );

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (val) => {
      if (!val) return true;
      return /^[+\d\s().-]{7,20}$/.test(val);
    },
    { message: "Please enter a valid phone number (7-20 digits/symbols)" }
  );

export const createListingRequestSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(120, "Organization name is too long"),
  organizationType: z
    .string()
    .trim()
    .min(2, "Organization category/type is required")
    .max(60),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  website: requiredHttpUrl,
  logoUrl: optionalHttpUrl,
  location: z.string().trim().max(120).optional().default(""),
  contactPersonName: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid contact email address"),
  contactPhone: optionalPhoneSchema,
  submittedByName: z.string().trim().max(100).optional().default(""),
});

export const rejectListingRequestSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5, "Rejection reason is required (minimum 5 characters)")
    .max(1000, "Rejection reason cannot exceed 1000 characters"),
});

export const updateAdminOrganizationSchema = z
  .object({
    isPublished: z.boolean().optional(),
    status: z.enum(["approved", "suspended"]).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    website: optionalHttpUrl.optional(),
    logoUrl: optionalHttpUrl.optional(),
    location: z.string().trim().max(120).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one organization field must be provided",
  });

export const createPartnershipInquirySchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(120),
  contactName: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  phone: optionalPhoneSchema,
  organizationType: z
    .string()
    .trim()
    .min(2, "Organization type is required")
    .max(60),
  partnershipInterest: z
    .string()
    .trim()
    .min(2, "Partnership interest is required")
    .max(100),
  message: z
    .string()
    .trim()
    .min(15, "Message must be at least 15 characters")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export const updateInquiryStatusSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CLOSED"]),
  adminNotes: z.string().trim().max(1000).optional(),
});
