import mongoose, { Schema, Document, Model } from "mongoose";

export type EmailNotificationEventType =
  | "SESSION_ASSIGNED"
  | "SESSION_RESCHEDULED"
  | "SESSION_CANCELLED"
  | "SESSION_UPDATED"
  | "SESSION_REMINDER"
  | "ASSIGNMENT_CREATED"
  | "ASSIGNMENT_UPDATED"
  | "ASSIGNMENT_DEADLINE_CHANGED"
  | "ASSIGNMENT_CANCELLED"
  | "ASSIGNMENT_REASSIGNED"
  | "MENTOR_ASSIGNED"
  | "TEAM_MEMBER_JOINED"
  | "ANNOUNCEMENT_SENT"
  | "FEEDBACK_RECEIVED";

export type EmailTemplateKey =
  | "NEW_SESSION_ASSIGNED"
  | "SESSION_RESCHEDULED"
  | "SESSION_CANCELLED"
  | "NEW_ASSIGNMENT_ASSIGNED"
  | "ASSIGNMENT_UPDATED"
  | "ASSIGNMENT_DEADLINE_CHANGED"
  | "NEW_MENTOR_ASSIGNED"
  | "IMPORTANT_ANNOUNCEMENT"
  | "NEW_FEEDBACK_RECEIVED";

export type EmailDeliveryStatus = "Pending" | "Sent" | "Failed" | "Skipped";

export type EmailRelatedEntityType =
  | "session"
  | "assignment"
  | "team"
  | "feedback"
  | "announcement"
  | "evaluation"
  | "milestone";

export interface IEmailNotificationLog extends Document {
  notificationId: string;
  eventType: EmailNotificationEventType;
  templateName: EmailTemplateKey;
  recipientUserId?: mongoose.Types.ObjectId;
  recipientEmail: string;
  recipientName: string;
  recipientRole: string;
  relatedEntityType: EmailRelatedEntityType;
  relatedEntityId: string;
  dedupeKey: string;
  subject: string;
  resendEmailId?: string;
  status: EmailDeliveryStatus;
  statusReason: string;
  errorDetails?: string;
  metadata?: Record<string, any>;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EmailNotificationLogSchema = new Schema<IEmailNotificationLog>(
  {
    notificationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        "SESSION_ASSIGNED",
        "SESSION_RESCHEDULED",
        "SESSION_CANCELLED",
        "SESSION_UPDATED",
        "SESSION_REMINDER",
        "ASSIGNMENT_CREATED",
        "ASSIGNMENT_UPDATED",
        "ASSIGNMENT_DEADLINE_CHANGED",
        "ASSIGNMENT_CANCELLED",
        "ASSIGNMENT_REASSIGNED",
        "MENTOR_ASSIGNED",
        "TEAM_MEMBER_JOINED",
        "ANNOUNCEMENT_SENT",
        "FEEDBACK_RECEIVED",
      ],
      required: true,
      index: true,
    },
    templateName: {
      type: String,
      enum: [
        "NEW_SESSION_ASSIGNED",
        "SESSION_RESCHEDULED",
        "SESSION_CANCELLED",
        "NEW_ASSIGNMENT_ASSIGNED",
        "ASSIGNMENT_UPDATED",
        "ASSIGNMENT_DEADLINE_CHANGED",
        "NEW_MENTOR_ASSIGNED",
        "IMPORTANT_ANNOUNCEMENT",
        "NEW_FEEDBACK_RECEIVED",
      ],
      required: true,
    },
    recipientUserId: {
      type: Schema.Types.ObjectId,
      ref: "Participant",
      index: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    recipientName: {
      type: String,
      trim: true,
      default: "HackKro User",
    },
    recipientRole: {
      type: String,
      trim: true,
      default: "participant",
      index: true,
    },
    relatedEntityType: {
      type: String,
      enum: [
        "session",
        "assignment",
        "team",
        "feedback",
        "announcement",
        "evaluation",
        "milestone",
      ],
      required: true,
    },
    relatedEntityId: {
      type: String,
      required: true,
      index: true,
    },
    dedupeKey: {
      type: String,
      required: true,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    resendEmailId: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Pending", "Sent", "Failed", "Skipped"],
      default: "Pending",
      index: true,
    },
    statusReason: {
      type: String,
      trim: true,
      default: "",
    },
    errorDetails: {
      type: String,
      trim: true,
      default: "",
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    sentAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

EmailNotificationLogSchema.index({ createdAt: -1 });

export const EmailNotificationLog: Model<IEmailNotificationLog> =
  mongoose.models.EmailNotificationLog ||
  mongoose.model<IEmailNotificationLog>(
    "EmailNotificationLog",
    EmailNotificationLogSchema
  );
