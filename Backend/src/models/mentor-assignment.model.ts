import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMilestoneItem {
  id: string;
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed";
  dueDate?: Date;
  completedAt?: Date;
}

export interface ITeamUpdateItem {
  id: string;
  authorName: string;
  authorRole: "team" | "mentor";
  message: string;
  createdAt: Date;
}

export type TeamHealthStatus =
  | "On Track"
  | "Needs Attention"
  | "At Risk"
  | "Completed";

export interface IMentorAssignment extends Document {
  mentorId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  opportunityId: string;
  projectTitle: string;
  projectDescription: string;
  status: TeamHealthStatus;
  progressPercent: number;
  milestones: IMilestoneItem[];
  updates: ITeamUpdateItem[];
  assignedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const MilestoneItemSchema = new Schema<IMilestoneItem>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending",
    },
    dueDate: { type: Date },
    completedAt: { type: Date },
  },
  { _id: false }
);

const TeamUpdateItemSchema = new Schema<ITeamUpdateItem>(
  {
    id: { type: String, required: true },
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, enum: ["team", "mentor"], default: "team" },
    message: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const MentorAssignmentSchema = new Schema<IMentorAssignment>(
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
    opportunityId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    projectTitle: {
      type: String,
      required: true,
      trim: true,
    },
    projectDescription: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["On Track", "Needs Attention", "At Risk", "Completed"],
      default: "On Track",
    },
    progressPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    milestones: { type: [MilestoneItemSchema], default: [] },
    updates: { type: [TeamUpdateItemSchema], default: [] },
    assignedBy: {
      type: String,
      trim: true,
      default: "HackKro Organizer System",
    },
  },
  { timestamps: true }
);

MentorAssignmentSchema.index({ mentorId: 1, teamId: 1 }, { unique: true });

export const MentorAssignment: Model<IMentorAssignment> =
  mongoose.models.MentorAssignment ||
  mongoose.model<IMentorAssignment>("MentorAssignment", MentorAssignmentSchema);
