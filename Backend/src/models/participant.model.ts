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
  role: "participant" | "judge";
  fullName: string;
  phone?: string;
  college?: string;
  course?: string;
  graduationYear?: string;
  designation?: string;
  organization?: string;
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
      enum: ["participant", "judge"],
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
    designation: {
      type: String,
      trim: true,
      default: "",
    },
    organization: {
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
      default: ["Student Hacker"],
    },
    certificates: {
      type: [CertificateSchema],
      default: [],
    },
    resumeUrl: {
      type: String,
      trim: true,
      default: "",
    },
    links: {
      github: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      portfolio: { type: String, trim: true, default: "" },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: any) => {
        ret.id = ret._id.toString();
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

ParticipantSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.passwordHash);
};

export const Participant: Model<IParticipant> =
  mongoose.models.Participant || mongoose.model<IParticipant>("Participant", ParticipantSchema);
