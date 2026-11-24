import mongoose, { Schema, Document, Model } from "mongoose";

export interface INotification extends Document {
  participantId: mongoose.Types.ObjectId;
  type: "registration" | "round" | "reminder" | "update";
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    participantId: { type: Schema.Types.ObjectId, ref: "Participant", required: true, index: true },
    type: {
      type: String,
      enum: ["registration", "round", "reminder", "update"],
      default: "update",
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);
