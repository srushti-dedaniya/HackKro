import mongoose, { Schema, Document, Model } from "mongoose";

export interface IJudgeAssignment extends Document {
  judgeId: mongoose.Types.ObjectId;
  opportunityId: string;
  round: string;
  evaluationDeadline: Date;
  status: "upcoming" | "active" | "completed";
  assignedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const JudgeAssignmentSchema = new Schema<IJudgeAssignment>(
  {
    judgeId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    opportunityId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    round: {
      type: String,
      required: true,
      trim: true,
    },
    evaluationDeadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["upcoming", "active", "completed"],
      default: "active",
    },
    assignedBy: {
      type: String,
      default: "HackKro Organizer System",
    },
  },
  { timestamps: true }
);

JudgeAssignmentSchema.index({ judgeId: 1, opportunityId: 1, round: 1 }, { unique: true });

export const JudgeAssignment: Model<IJudgeAssignment> =
  mongoose.models.JudgeAssignment ||
  mongoose.model<IJudgeAssignment>("JudgeAssignment", JudgeAssignmentSchema);
