import {
  AdminAnnouncementItem,
  AdminDispatchOptions,
  EmailNotificationLogItem,
  EmailNotificationSummary,
} from "@/types/admin-notifications";
import { PaginationMeta } from "@/types/week5";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

async function adminNotifFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }

  return json.data !== undefined ? json.data : json;
}

export async function getAdminNotificationSummary(): Promise<EmailNotificationSummary> {
  return adminNotifFetch("/admin/notifications/summary");
}

export async function listAdminEmailLogs(params?: {
  status?: string;
  eventType?: string;
  recipientRole?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: EmailNotificationLogItem[];
  counts: {
    all: number;
    sent: number;
    pending: number;
    failed: number;
    skipped: number;
  };
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.status && params.status !== "all") q.append("status", params.status);
  if (params?.eventType && params.eventType !== "all")
    q.append("eventType", params.eventType);
  if (params?.recipientRole && params.recipientRole !== "all")
    q.append("recipientRole", params.recipientRole);
  if (params?.search) q.append("search", params.search);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return adminNotifFetch(`/admin/notifications/logs${qs}`);
}

export async function listAdminAnnouncements(): Promise<AdminAnnouncementItem[]> {
  return adminNotifFetch("/admin/notifications/announcements");
}

export async function createAdminAnnouncement(payload: {
  title: string;
  message: string;
  targetAudience: "all" | "participant" | "mentor" | "judge" | "placement_officer";
  priority: "normal" | "important" | "urgent";
  actionLabel?: string;
  actionUrl?: string;
}): Promise<AdminAnnouncementItem> {
  return adminNotifFetch("/admin/notifications/announcements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAdminDispatchOptions(): Promise<AdminDispatchOptions> {
  return adminNotifFetch("/admin/notifications/options");
}

export async function adminAssignMentor(payload: {
  mentorId: string;
  teamId: string;
  projectTitle?: string;
  projectDescription?: string;
}) {
  return adminNotifFetch("/admin/notifications/mentor-assignments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminAssignTask(payload: {
  title: string;
  description?: string;
  instructions?: string;
  resourceUrl?: string;
  dueDate: string;
  teamId?: string;
  assignedParticipantIds?: string[];
}) {
  return adminNotifFetch("/admin/notifications/assignments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminAssignSession(payload: {
  mentorId: string;
  sessionType: "one_to_one" | "group";
  teamIds: string[];
  title: string;
  description?: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  instructions?: string;
}) {
  return adminNotifFetch("/admin/notifications/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
