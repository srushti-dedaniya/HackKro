import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcryptjs";

export interface ICertificate {
  id: string;
  title: string;
  event: string;
  issuedAt: string;
  credentialUrl?: string;
}

export interface IParticipant extends Document {
  email: string;
  passwordHash: string;
  role: "participant";
  fullName: string;
  phone?: string;
  college?: string;
  course?: string;
  graduationYear?: string;
  bio?: string;
  skills: string[];
  points: number;
  badges: string[];
  certificates: ICertificate[];
  resumeUrl?: string;
  links: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
  createdAt: Date;
  updatedAt: Date;
  comparePassword(password: string): Promise<boolean>;
}

const CertificateSchema = new Schema<ICertificate>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    event: { type: String, required: true },
    issuedAt: { type: String, required: true },
    credentialUrl: { type: String },
  },
  { _id: false }
);

const ParticipantSchema = new Schema<IParticipant>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["participant"],
      default: "participant",
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    college: {
      type: String,
      trim: true,
      default: "",
    },
    course: {
      type: String,
      trim: true,
      default: "",
    },
    graduationYear: {
      type: String,
      trim: true,
      default: "",
    },
    bio: {
      type: String,
      trim: true,
      default: "",
    },
    skills: {
      type: [String],
      default: ["React", "TypeScript", "Node.js"],
    },
    points: {
      type: Number,
      default: 120,
    },
    badges: {
      type: [String],
      default: ["Student Hacker", "Early Bird"],
    },
    certificates: {
      type: [CertificateSchema],
      default: [],
    },
    resumeUrl: {
      type: String,
      default: "",
    },
    links: {
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

ParticipantSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.passwordHash);
};

export const Participant: Model<IParticipant> =
  mongoose.models.Participant || mongoose.model<IParticipant>("Participant", ParticipantSchema);
