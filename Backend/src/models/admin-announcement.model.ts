import mongoose, { Schema, Document, Model } from "mongoose";

export type AnnouncementAudience =
  | "all"
  | "participant"
  | "mentor"
  | "judge"
  | "placement_officer";

export interface IAdminAnnouncement extends Document {
  title: string;
  message: string;
  targetAudience: AnnouncementAudience;
  priority: "normal" | "important" | "urgent";
  actionLabel?: string;
  actionUrl?: string;
  createdByUserId: mongoose.Types.ObjectId;
  createdByName: string;
  recipientCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const AdminAnnouncementSchema = new Schema<IAdminAnnouncement>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    targetAudience: {
      type: String,
      enum: ["all", "participant", "mentor", "judge", "placement_officer"],
      default: "all",
      index: true,
    },
    priority: {
      type: String,
      enum: ["normal", "important", "urgent"],
      default: "important",
    },
    actionLabel: {
      type: String,
      trim: true,
      default: "Open HackKro",
    },
    actionUrl: {
      type: String,
      trim: true,
      default: "",
    },
    createdByUserId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
    },
    recipientCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const AdminAnnouncement: Model<IAdminAnnouncement> =
  mongoose.models.AdminAnnouncement ||
  mongoose.model<IAdminAnnouncement>("AdminAnnouncement", AdminAnnouncementSchema);
