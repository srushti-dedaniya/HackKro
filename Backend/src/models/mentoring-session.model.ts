import mongoose, { Schema, Document, Model } from "mongoose";

export type MentoringSessionType = "one_to_one" | "group";
export type MentoringSessionStatus = "upcoming" | "completed" | "cancelled";

export interface IMentoringSession extends Document {
  mentorId: mongoose.Types.ObjectId;
  sessionType: MentoringSessionType;
  teamIds: mongoose.Types.ObjectId[];
  title: string;
  description: string;
  scheduledAt: Date;
  durationMinutes: number;
  meetingLink: string;
  status: MentoringSessionStatus;
  reminderSent: boolean;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MentoringSessionSchema = new Schema<IMentoringSession>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    sessionType: {
      type: String,
      enum: ["one_to_one", "group"],
      default: "one_to_one",
    },
    teamIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Team" }],
      required: true,
      validate: {
        validator: (arr: mongoose.Types.ObjectId[]) => arr.length > 0,
        message: "At least one assigned team must be selected",
      },
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      min: 15,
      max: 240,
      default: 45,
    },
    meetingLink: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled"],
      default: "upcoming",
      index: true,
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
    cancelReason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export const MentoringSession: Model<IMentoringSession> =
  mongoose.models.MentoringSession ||
  mongoose.model<IMentoringSession>("MentoringSession", MentoringSessionSchema);
