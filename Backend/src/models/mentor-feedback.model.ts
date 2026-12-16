import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMentorFeedback extends Document {
  mentorId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  sessionId?: mongoose.Types.ObjectId;
  category: "team" | "session" | "milestone";
  rating: number;
  comments: string;
  improvements: string;
  createdAt: Date;
  updatedAt: Date;
}

const MentorFeedbackSchema = new Schema<IMentorFeedback>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "MentoringSession",
    },
    category: {
      type: String,
      enum: ["team", "session", "milestone"],
      default: "team",
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comments: {
      type: String,
      required: true,
      trim: true,
    },
    improvements: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export const MentorFeedback: Model<IMentorFeedback> =
  mongoose.models.MentorFeedback ||
  mongoose.model<IMentorFeedback>("MentorFeedback", MentorFeedbackSchema);
