import {
  AssignedTeamDetail,
  AssignedTeamItem,
  DoubtThreadSummary,
  MentorAnalyticsData,
  MentorChatMessage,
  MentorDashboardData,
  MentorFeedbackRecord,
  MentorSessionItem,
  MilestoneItem,
  TeamHealthStatus,
} from "@/types/mentor";
import { AvailabilitySlot, ParticipantProfile } from "@/types/participant";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

async function mentorFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "include",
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

export async function getMentorDashboard(): Promise<MentorDashboardData> {
  return mentorFetch<MentorDashboardData>("/mentor/dashboard");
}

export async function getMentorProfile(): Promise<ParticipantProfile> {
  return mentorFetch<ParticipantProfile>("/mentor/profile");
}

export async function updateMentorProfile(payload: {
  fullName?: string;
  phone?: string;
  designation?: string;
  organization?: string;
  bio?: string;
  expertiseAreas?: string[];
  skills?: string[];
  experienceYears?: number;
  availabilityStatus?: "Available" | "Busy" | "Offline";
  availabilitySlots?: AvailabilitySlot[];
  links?: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
}): Promise<ParticipantProfile> {
  return mentorFetch<ParticipantProfile>("/mentor/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function listAssignedTeams(params?: {
  search?: string;
  eventId?: string;
  status?: string;
}): Promise<{
  teams: AssignedTeamItem[];
  events: { id: string; title: string }[];
}> {
  const q = new URLSearchParams();
  if (params?.search) q.append("search", params.search);
  if (params?.eventId && params.eventId !== "all") q.append("eventId", params.eventId);
  if (params?.status && params.status !== "all") q.append("status", params.status);
  const qs = q.toString() ? `?${q.toString()}` : "";
  return mentorFetch(`/mentor/teams${qs}`);
}

export async function getAssignedTeamDetail(
  teamId: string
): Promise<AssignedTeamDetail> {
  return mentorFetch<AssignedTeamDetail>(`/mentor/teams/${teamId}`);
}

export async function updateTeamProgress(
  teamId: string,
  payload: {
    status?: TeamHealthStatus;
    progressPercent?: number;
    milestones?: MilestoneItem[];
    newUpdateMessage?: string;
  }
): Promise<{
  status: TeamHealthStatus;
  progressPercent: number;
  milestones: MilestoneItem[];
  updates: any[];
}> {
  return mentorFetch(`/mentor/teams/${teamId}/progress`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listMentorSessions(params?: {
  status?: string;
  type?: string;
  teamId?: string;
}): Promise<{
  sessions: MentorSessionItem[];
  assignedTeamOptions: { id: string; name: string; projectTitle: string }[];
}> {
  const q = new URLSearchParams();
  if (params?.status && params.status !== "all") q.append("status", params.status);
  if (params?.type && params.type !== "all") q.append("type", params.type);
  if (params?.teamId && params.teamId !== "all") q.append("teamId", params.teamId);
  const qs = q.toString() ? `?${q.toString()}` : "";
  return mentorFetch(`/mentor/sessions${qs}`);
}

export async function createMentorSession(payload: {
  sessionType: "one_to_one" | "group";
  teamIds: string[];
  title: string;
  description?: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  sendReminder?: boolean;
}): Promise<MentorSessionItem> {
  return mentorFetch<MentorSessionItem>("/mentor/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMentorSession(
  id: string,
  payload: Partial<{
    sessionType: "one_to_one" | "group";
    teamIds: string[];
    title: string;
    description: string;
    scheduledAt: string;
    durationMinutes: number;
    meetingLink: string;
    status: "upcoming" | "completed" | "cancelled";
  }>
): Promise<MentorSessionItem> {
  return mentorFetch<MentorSessionItem>(`/mentor/sessions/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function cancelMentorSession(
  id: string,
  reason?: string
): Promise<MentorSessionItem> {
  return mentorFetch<MentorSessionItem>(`/mentor/sessions/${id}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}

export async function listDoubtThreads(): Promise<DoubtThreadSummary[]> {
  return mentorFetch<DoubtThreadSummary[]>("/mentor/doubts");
}

export async function getTeamMessages(teamId: string): Promise<{
  teamId: string;
  teamName: string;
  projectTitle: string;
  messages: MentorChatMessage[];
}> {
  return mentorFetch(`/mentor/doubts/${teamId}`);
}

export async function sendTeamMessage(
  teamId: string,
  payload: {
    messageType?: "reply" | "resource";
    content: string;
    resourceTitle?: string;
    resourceUrl?: string;
  }
): Promise<MentorChatMessage> {
  return mentorFetch<MentorChatMessage>(`/mentor/doubts/${teamId}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listMentorFeedback(teamId?: string): Promise<{
  feedbacks: MentorFeedbackRecord[];
  teamOptions: { id: string; name: string; projectTitle: string }[];
  sessionOptions: {
    id: string;
    title: string;
    teamIds: string[];
    scheduledAt: string;
  }[];
}> {
  const qs = teamId && teamId !== "all" ? `?teamId=${encodeURIComponent(teamId)}` : "";
  return mentorFetch(`/mentor/feedback${qs}`);
}

export async function submitMentorFeedback(payload: {
  teamId: string;
  sessionId?: string;
  category: "team" | "session" | "milestone";
  rating: number;
  comments: string;
  improvements?: string;
}): Promise<MentorFeedbackRecord> {
  return mentorFetch<MentorFeedbackRecord>("/mentor/feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMentorAnalytics(): Promise<MentorAnalyticsData> {
  return mentorFetch<MentorAnalyticsData>("/mentor/analytics");
}
