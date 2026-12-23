import mongoose, { Schema, Document, Model } from "mongoose";

export type AdminAuditAction =
  | "LISTING_REQUEST_APPROVED"
  | "LISTING_REQUEST_REJECTED"
  | "ORGANIZATION_UPDATED"
  | "INQUIRY_STATUS_UPDATED";

export type AdminAuditEntityType =
  | "listing_request"
  | "organization"
  | "partnership_inquiry";

export interface IAdminAuditLog extends Document {
  adminId: mongoose.Types.ObjectId;
  adminEmail: string;
  adminName: string;
  action: AdminAuditAction;
  entityType: AdminAuditEntityType;
  entityId: string;
  previousState?: Record<string, any>;
  newState?: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const AdminAuditLogSchema = new Schema<IAdminAuditLog>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
      index: true,
    },
    adminEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    adminName: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      enum: [
        "LISTING_REQUEST_APPROVED",
        "LISTING_REQUEST_REJECTED",
        "ORGANIZATION_UPDATED",
        "INQUIRY_STATUS_UPDATED",
      ],
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ["listing_request", "organization", "partnership_inquiry"],
      required: true,
      index: true,
    },
    entityId: {
      type: String,
      required: true,
      index: true,
    },
    previousState: {
      type: Schema.Types.Mixed,
      default: {},
    },
    newState: {
      type: Schema.Types.Mixed,
      default: {},
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AdminAuditLog: Model<IAdminAuditLog> =
  mongoose.models.AdminAuditLog ||
  mongoose.model<IAdminAuditLog>("AdminAuditLog", AdminAuditLogSchema);
