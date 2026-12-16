import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMentorMessage extends Document {
  mentorId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  senderId?: mongoose.Types.ObjectId;
  senderRole: "mentor" | "participant";
  senderName: string;
  messageType: "doubt" | "reply" | "resource";
  content: string;
  resourceTitle?: string;
  resourceUrl?: string;
  readByMentor: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MentorMessageSchema = new Schema<IMentorMessage>(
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
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
    },
    senderRole: {
      type: String,
      enum: ["mentor", "participant"],
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
    },
    messageType: {
      type: String,
      enum: ["doubt", "reply", "resource"],
      default: "reply",
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    resourceTitle: {
      type: String,
      trim: true,
      default: "",
    },
    resourceUrl: {
      type: String,
      trim: true,
      default: "",
    },
    readByMentor: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

MentorMessageSchema.index({ mentorId: 1, teamId: 1, createdAt: 1 });

export const MentorMessage: Model<IMentorMessage> =
  mongoose.models.MentorMessage ||
  mongoose.model<IMentorMessage>("MentorMessage", MentorMessageSchema);
