import { z } from "zod";

export const criterionScoreInputSchema = z.object({
  criterionKey: z.string().min(1, "Criterion key is required"),
  score: z
    .number({ invalid_type_error: "Score must be a valid number" })
    .finite("Score must be a finite number")
    .min(0, "Score cannot be negative"),
});

export const saveDraftEvaluationSchema = z.object({
  submissionId: z.string().min(1, "Submission ID is required"),
  criteriaScores: z.array(criterionScoreInputSchema).default([]),
  totalScore: z.number().finite().optional(),
  feedback: z.string().max(2000, "Feedback must be 2000 characters or less").optional().default(""),
  reviewDecision: z.enum(["review", "shortlisted", "rejected"]).optional().default("review"),
});

export const submitFinalEvaluationSchema = z.object({
  submissionId: z.string().min(1, "Submission ID is required"),
  criteriaScores: z.array(criterionScoreInputSchema).min(1, "Criterion scores are required"),
  totalScore: z.number().finite().optional(),
  feedback: z
    .string()
    .trim()
    .min(5, "Please provide constructive evaluation feedback (at least 5 characters) before final submission.")
    .max(2000, "Feedback must be 2000 characters or less"),
  reviewDecision: z.enum(["review", "shortlisted", "rejected"]).default("review"),
});
