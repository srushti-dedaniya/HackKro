import mongoose, { Schema, Document, Model } from "mongoose";

export type PlacementApplicationStatus =
  | "Applied"
  | "Shortlisted"
  | "Interview"
  | "Selected"
  | "Rejected";

export interface IPlacementApplication extends Document {
  driveId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  status: PlacementApplicationStatus;
  notes?: string;
  appliedAt: Date;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PlacementApplicationSchema = new Schema<IPlacementApplication>(
  {
    driveId: {
      type: Schema.Types.ObjectId,
      ref: "PlacementDrive",
      required: true,
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"],
      default: "Applied",
      index: true,
    },
    notes: { type: String, trim: true, default: "" },
    appliedAt: { type: Date, default: Date.now },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Participant" },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: any) => {
        ret.id = ret._id.toString();
        return ret;
      },
    },
  }
);

// Prevent duplicate applications for the same student and drive
PlacementApplicationSchema.index({ driveId: 1, studentId: 1 }, { unique: true });

export const PlacementApplication: Model<IPlacementApplication> =
  mongoose.models.PlacementApplication ||
  mongoose.model<IPlacementApplication>(
    "PlacementApplication",
    PlacementApplicationSchema
  );
