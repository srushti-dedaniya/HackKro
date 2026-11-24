import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITeamMemberItem {
  participantId?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  role: "leader" | "member";
  joinedAt: Date;
}

export interface ITeam extends Document {
  name: string;
  opportunityId: string;
  opportunityTitle: string;
  code: string;
  maxSize: number;
  leaderId: mongoose.Types.ObjectId;
  members: ITeamMemberItem[];
  createdAt: Date;
  updatedAt: Date;
}

const TeamMemberItemSchema = new Schema<ITeamMemberItem>(
  {
    participantId: { type: Schema.Types.ObjectId, ref: "Participant" },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ["leader", "member"], default: "member" },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TeamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true },
    opportunityId: { type: String, required: true, index: true, trim: true },
    opportunityTitle: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    maxSize: { type: Number, default: 4 },
    leaderId: { type: Schema.Types.ObjectId, ref: "Participant", required: true },
    members: { type: [TeamMemberItemSchema], default: [] },
  },
  { timestamps: true }
);

export const Team: Model<ITeam> =
  mongoose.models.Team || mongoose.model<ITeam>("Team", TeamSchema);
