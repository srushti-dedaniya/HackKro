import mongoose, { Schema, Document, Model } from "mongoose";

export type PartnershipInquiryStatus = "NEW" | "CONTACTED" | "CLOSED";

export interface IPartnershipInquiry extends Document {
  organizationName: string;
  contactName: string;
  email: string;
  phone: string;
  organizationType: string;
  partnershipInterest: string;
  message: string;
  status: PartnershipInquiryStatus;
  adminNotes: string;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PartnershipInquirySchema = new Schema<IPartnershipInquiry>(
  {
    organizationName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    contactName: {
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
      trim: true,
      default: "",
    },
    organizationType: {
      type: String,
      required: true,
      trim: true,
    },
    partnershipInterest: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "CLOSED"],
      default: "NEW",
      index: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      default: "",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
    },
  },
  { timestamps: true }
);

export const PartnershipInquiry: Model<IPartnershipInquiry> =
  mongoose.models.PartnershipInquiry ||
  mongoose.model<IPartnershipInquiry>("PartnershipInquiry", PartnershipInquirySchema);
