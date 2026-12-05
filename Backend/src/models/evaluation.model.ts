import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICriterionScore {
  criterionKey: string;
  title: string;
  maxScore: number;
  score: number;
}

export interface IAuditEntry {
  action: "draft_saved" | "final_submitted";
  by: mongoose.Types.ObjectId;
  at: Date;
  note?: string;
}

export interface IEvaluation extends Document {
  submissionId: mongoose.Types.ObjectId;
  opportunityId: string;
  round: string;
  judgeId: mongoose.Types.ObjectId;
  criteriaScores: ICriterionScore[];
  totalScore: number;
  maxPossibleScore: number;
  feedback: string;
  reviewDecision?: "review" | "shortlisted" | "rejected";
  status: "draft" | "final";
  rubricSnapshot: {
    version: number;
    source: string;
    criteria: {
      key: string;
      title: string;
      maxScore: number;
      required: boolean;
    }[];
  };
  submittedAt?: Date;
  auditLogs: IAuditEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const CriterionScoreSchema = new Schema<ICriterionScore>(
  {
    criterionKey: { type: String, required: true },
    title: { type: String, required: true },
    maxScore: { type: Number, required: true },
    score: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const AuditEntrySchema = new Schema<IAuditEntry>(
  {
    action: { type: String, enum: ["draft_saved", "final_submitted"], required: true },
    by: { type: Schema.Types.ObjectId, ref: "Participant", required: true },
    at: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false }
);

const EvaluationSchema = new Schema<IEvaluation>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: "Submission",
      required: true,
      index: true,
    },
    opportunityId: { type: String, required: true, index: true },
    round: { type: String, required: true },
    judgeId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    criteriaScores: { type: [CriterionScoreSchema], default: [] },
    totalScore: { type: Number, required: true, min: 0 },
    maxPossibleScore: { type: Number, required: true, min: 1 },
    feedback: { type: String, default: "", trim: true },
    reviewDecision: {
      type: String,
      enum: ["review", "shortlisted", "rejected"],
      default: "review",
    },
    status: {
      type: String,
      enum: ["draft", "final"],
      default: "draft",
      index: true,
    },
    rubricSnapshot: {
      version: { type: Number, default: 1 },
      source: { type: String, default: "development_default" },
      criteria: [
        {
          key: String,
          title: String,
          maxScore: Number,
          required: Boolean,
        },
      ],
    },
    submittedAt: { type: Date },
    auditLogs: { type: [AuditEntrySchema], default: [] },
  },
  { timestamps: true }
);

// Prevent duplicate evaluation documents (and duplicate finals) per judge per submission
EvaluationSchema.index({ judgeId: 1, submissionId: 1 }, { unique: true });

export const Evaluation: Model<IEvaluation> =
  mongoose.models.Evaluation || mongoose.model<IEvaluation>("Evaluation", EvaluationSchema);
