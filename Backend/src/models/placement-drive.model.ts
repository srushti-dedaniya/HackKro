import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPlacementDrive extends Document {
  companyName: string;
  jobTitle: string;
  jobDescription: string;
  jobLocation: string;
  requiredSkills: string[];
  eligibilityCriteria: string;
  eligibleBranches: string[];
  minCgpa: number;
  graduationYear: string;
  packageCtc: string;
  applicationDeadline: Date;
  driveDate: Date;
  vacancies: number;
  status: "Active" | "Closed" | "Upcoming";
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PlacementDriveSchema = new Schema<IPlacementDrive>(
  {
    companyName: { type: String, required: true, trim: true, index: true },
    jobTitle: { type: String, required: true, trim: true },
    jobDescription: { type: String, required: true, trim: true },
    jobLocation: { type: String, required: true, trim: true },
    requiredSkills: { type: [String], default: [] },
    eligibilityCriteria: { type: String, required: true, trim: true },
    eligibleBranches: { type: [String], default: ["CSE", "IT", "ECE"] },
    minCgpa: { type: Number, required: true, min: 0, max: 10, default: 6.5 },
    graduationYear: { type: String, required: true, trim: true },
    packageCtc: { type: String, required: true, trim: true },
    applicationDeadline: { type: Date, required: true },
    driveDate: { type: Date, required: true },
    vacancies: { type: Number, required: true, min: 1, default: 1 },
    status: {
      type: String,
      enum: ["Active", "Closed", "Upcoming"],
      default: "Active",
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
    },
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

export const PlacementDrive: Model<IPlacementDrive> =
  mongoose.models.PlacementDrive ||
  mongoose.model<IPlacementDrive>("PlacementDrive", PlacementDriveSchema);
