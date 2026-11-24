import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRegistration extends Document {
  opportunityId: string;
  eventId?: string; // alias compatible with official HackKro schema
  eventTitle: string;
  registrationId: string;
  participantId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  college: string;
  graduationYear?: string;
  branch?: string;
  participationType: "solo" | "team";
  teamId?: string;
  teamName?: string;
  currentRound: number;
  roundStatuses: string[];
  status: "registered" | "completed" | "withdrawn" | "cancelled";
  registeredAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>(
  {
    opportunityId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    eventId: {
      type: String,
      trim: true,
    },
    eventTitle: {
      type: String,
      required: true,
      trim: true,
    },
    registrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    participantId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    college: {
      type: String,
      required: true,
      trim: true,
    },
    graduationYear: {
      type: String,
      trim: true,
    },
    branch: {
      type: String,
      trim: true,
    },
    participationType: {
      type: String,
      enum: ["solo", "team"],
      default: "solo",
    },
    teamId: {
      type: String,
      trim: true,
    },
    teamName: {
      type: String,
      trim: true,
    },
    currentRound: {
      type: Number,
      default: 0,
    },
    roundStatuses: {
      type: [String],
      default: ["upcoming"],
    },
    status: {
      type: String,
      enum: ["registered", "completed", "withdrawn", "cancelled"],
      default: "registered",
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate active registration at the database level
RegistrationSchema.index(
  { opportunityId: 1, email: 1, status: 1 },
  { unique: false }
);

export const Registration: Model<IRegistration> =
  mongoose.models.Registration || mongoose.model<IRegistration>("Registration", RegistrationSchema);
