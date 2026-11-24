import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISubmission extends Document {
  opportunityId: string;
  opportunityTitle: string;
  round: string;
  participantId: mongoose.Types.ObjectId;
  teamId?: string;
  type: "link" | "file";
  value: string;
  status: "submitted" | "review" | "selected" | "shortlisted" | "rejected";
  feedback?: string;
  notes?: string;
  submittedAt: Date;
}

const SubmissionSchema = new Schema<ISubmission>(
  {
    opportunityId: { type: String, required: true, index: true },
    opportunityTitle: { type: String, required: true },
    round: { type: String, required: true },
    participantId: { type: Schema.Types.ObjectId, ref: "Participant", required: true, index: true },
    teamId: { type: String },
    type: { type: String, enum: ["link", "file"], default: "link" },
    value: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["submitted", "review", "selected", "shortlisted", "rejected"],
      default: "submitted",
    },
    feedback: { type: String, default: "" },
    notes: { type: String, default: "" },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Submission: Model<ISubmission> =
  mongoose.models.Submission || mongoose.model<ISubmission>("Submission", SubmissionSchema);
