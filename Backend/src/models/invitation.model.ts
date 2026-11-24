import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInvitation extends Document {
  teamId: string;
  teamName: string;
  opportunityTitle: string;
  from: string;
  toEmail: string;
  toParticipantId?: mongoose.Types.ObjectId;
  status: "pending" | "accepted" | "declined";
  createdAt: Date;
}

const InvitationSchema = new Schema<IInvitation>(
  {
    teamId: { type: String, required: true, index: true },
    teamName: { type: String, required: true },
    opportunityTitle: { type: String, required: true },
    from: { type: String, required: true },
    toEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    toParticipantId: { type: Schema.Types.ObjectId, ref: "Participant" },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Invitation: Model<IInvitation> =
  mongoose.models.Invitation || mongoose.model<IInvitation>("Invitation", InvitationSchema);
