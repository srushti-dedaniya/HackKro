import mongoose, { Schema, Document, Model } from "mongoose";

export type ListingRequestStatus = "pending" | "approved" | "rejected";

export interface IOrganizationListingRequest extends Document {
  organizationName: string;
  organizationType: string;
  description: string;
  website: string;
  logoUrl: string;
  location: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  submittedByName: string;
  status: ListingRequestStatus;
  rejectionReason: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  approvedOrganizationId?: mongoose.Types.ObjectId;
  approvedOrganizationSlug?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationListingRequestSchema = new Schema<IOrganizationListingRequest>(
  {
    organizationName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    organizationType: {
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
      required: true,
      trim: true,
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
    contactPersonName: {
      type: String,
      required: true,
      trim: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },
    submittedByName: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
    },
    reviewedAt: {
      type: Date,
    },
    approvedOrganizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
    },
    approvedOrganizationSlug: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export const OrganizationListingRequest: Model<IOrganizationListingRequest> =
  mongoose.models.OrganizationListingRequest ||
  mongoose.model<IOrganizationListingRequest>(
    "OrganizationListingRequest",
    OrganizationListingRequestSchema
  );
