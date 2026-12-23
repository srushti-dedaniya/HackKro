import mongoose, { Schema, Document, Model } from "mongoose";

export type OrganizationApprovalStatus = "approved" | "suspended";

export interface IOrganization extends Document {
  name: string;
  slug: string;
  category: string;
  description: string;
  website: string;
  logoUrl: string;
  location: string;
  contactEmail: string;
  contactPersonName: string;
  status: OrganizationApprovalStatus;
  isPublished: boolean;
  sourceRequestId?: mongoose.Types.ObjectId;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },
    logoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },
    contactPersonName: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["approved", "suspended"],
      default: "approved",
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    sourceRequestId: {
      type: Schema.Types.ObjectId,
      ref: "OrganizationListingRequest",
      unique: true,
      sparse: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
    },
    approvedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const Organization: Model<IOrganization> =
  mongoose.models.Organization ||
  mongoose.model<IOrganization>("Organization", OrganizationSchema);
