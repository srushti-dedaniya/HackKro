import mongoose, { Schema, Document, Model } from "mongoose";

export type TaskAssignmentStatus = "active" | "completed" | "cancelled";

export interface ITaskAssignment extends Document {
  title: string;
  description: string;
  instructions: string;
  resourceUrl: string;
  dueDate: Date;
  opportunityId?: string;
  teamId?: mongoose.Types.ObjectId;
  assignedParticipantIds: mongoose.Types.ObjectId[];
  assignedByUserId: mongoose.Types.ObjectId;
  assignedByName: string;
  assignedByRole: "mentor" | "admin";
  status: TaskAssignmentStatus;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TaskAssignmentSchema = new Schema<ITaskAssignment>(
  {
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
    instructions: {
      type: String,
      trim: true,
      default: "",
    },
    resourceUrl: {
      type: String,
      trim: true,
      default: "",
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    opportunityId: {
      type: String,
      trim: true,
      default: "",
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      index: true,
    },
    assignedParticipantIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Participant" }],
      default: [],
      index: true,
    },
    assignedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    assignedByName: {
      type: String,
      required: true,
      trim: true,
    },
    assignedByRole: {
      type: String,
      enum: ["mentor", "admin"],
      default: "mentor",
    },
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
      index: true,
    },
    cancelReason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export const TaskAssignment: Model<ITaskAssignment> =
  mongoose.models.TaskAssignment ||
  mongoose.model<ITaskAssignment>("TaskAssignment", TaskAssignmentSchema);
