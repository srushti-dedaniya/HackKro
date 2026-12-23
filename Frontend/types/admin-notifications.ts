export type EmailDeliveryStatus = "Pending" | "Sent" | "Failed" | "Skipped";

export interface EmailNotificationSummary {
  counts: {
    total: number;
    sent: number;
    pending: number;
    failed: number;
    skipped: number;
  };
  announcementsCount: number;
  activeTasksCount: number;
  emailConfig: {
    configured: boolean;
    enabled: boolean;
    from: string;
  };
}

export interface EmailNotificationLogItem {
  id: string;
  notificationId: string;
  eventType: string;
  templateName: string;
  recipientUserId: string;
  recipientEmail: string;
  recipientName: string;
  recipientRole: string;
  relatedEntityType: string;
  relatedEntityId: string;
  subject: string;
  resendEmailId: string;
  status: EmailDeliveryStatus;
  statusReason: string;
  errorDetails: string;
  metadata: Record<string, any>;
  createdAt: string;
  sentAt: string | null;
}

export interface AdminAnnouncementItem {
  id: string;
  title: string;
  message: string;
  targetAudience: "all" | "participant" | "mentor" | "judge" | "placement_officer";
  priority: "normal" | "important" | "urgent";
  actionLabel: string;
  actionUrl: string;
  createdByName: string;
  recipientCount: number;
  createdAt: string;
}

export interface AdminDispatchOptions {
  mentors: { id: string; name: string; email: string }[];
  teams: { id: string; name: string; opportunityTitle: string }[];
  participants: { id: string; name: string; email: string; college: string }[];
}
