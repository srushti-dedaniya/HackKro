export type TeamHealthStatus = "On Track" | "Needs Attention" | "At Risk" | "Completed";
export type MentoringSessionType = "one_to_one" | "group";
export type MentoringSessionStatus = "upcoming" | "completed" | "cancelled";

export interface MentorDashboardStats {
  totalAssignedTeams: number;
  upcomingSessionsCount: number;
  pendingFeedbackCount: number;
  completedSessionsCount: number;
  unreadDoubtsCount: number;
}

export interface MentorTeamPreview {
  id: string;
  assignmentId: string;
  teamName: string;
  eventId: string;
  eventTitle: string;
  projectTitle: string;
  status: TeamHealthStatus;
  progressPercent: number;
  memberCount: number;
  completedMilestones: number;
  totalMilestones: number;
}

export interface MentorSessionItem {
  id: string;
  title: string;
  description?: string;
  sessionType: MentoringSessionType;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  status: MentoringSessionStatus;
  reminderSent?: boolean;
  cancelReason?: string;
  teams: { id: string; name: string }[];
  createdAt?: string;
}

export interface MentorActivityItem {
  id: string;
  type: "session" | "feedback" | "milestone";
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface MentorDashboardData {
  stats: MentorDashboardStats;
  assignedTeams: MentorTeamPreview[];
  upcomingSessions: MentorSessionItem[];
  recentActivities: MentorActivityItem[];
}

export interface MentorTeamMember {
  name: string;
  email: string;
  role: "leader" | "member";
  joinedAt?: string;
}

export interface AssignedTeamItem {
  id: string;
  assignmentId: string;
  teamName: string;
  teamCode: string;
  opportunityId: string;
  eventName: string;
  projectTitle: string;
  projectDescription: string;
  status: TeamHealthStatus;
  progressPercent: number;
  leaderName: string;
  leaderEmail: string;
  members: MentorTeamMember[];
  completedMilestones: number;
  totalMilestones: number;
  submissionsCount: number;
  unreadDoubtsCount: number;
  updatedAt: string;
}

export interface MilestoneItem {
  id: string;
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed";
  dueDate?: string;
  completedAt?: string;
}

export interface TeamUpdateItem {
  id: string;
  authorName: string;
  authorRole: "team" | "mentor";
  message: string;
  createdAt: string;
}

export interface AssignedTeamDetail {
  id: string;
  assignmentId: string;
  teamName: string;
  teamCode: string;
  opportunityId: string;
  eventName: string;
  eventMode: string;
  projectTitle: string;
  projectDescription: string;
  status: TeamHealthStatus;
  progressPercent: number;
  leaderName: string;
  leaderEmail: string;
  members: MentorTeamMember[];
  milestones: MilestoneItem[];
  updates: TeamUpdateItem[];
  submissions: {
    id: string;
    round: string;
    type: "link" | "file";
    value: string;
    status: string;
    notes: string;
    submittedAt: string;
  }[];
  sessions: {
    id: string;
    title: string;
    sessionType: MentoringSessionType;
    scheduledAt: string;
    durationMinutes: number;
    meetingLink: string;
    status: MentoringSessionStatus;
  }[];
  feedbackHistory: {
    id: string;
    category: "team" | "session" | "milestone";
    rating: number;
    comments: string;
    improvements: string;
    createdAt: string;
  }[];
  unreadDoubtsCount: number;
}

export interface DoubtThreadSummary {
  teamId: string;
  teamName: string;
  projectTitle: string;
  eventName: string;
  unreadCount: number;
  totalMessages: number;
  lastMessage: {
    content: string;
    senderName: string;
    senderRole: "mentor" | "participant";
    createdAt: string;
  } | null;
}

export interface MentorChatMessage {
  id: string;
  senderRole: "mentor" | "participant";
  senderName: string;
  messageType: "doubt" | "reply" | "resource";
  content: string;
  resourceTitle?: string;
  resourceUrl?: string;
  readByMentor: boolean;
  createdAt: string;
}

export interface MentorFeedbackRecord {
  id: string;
  teamId: string;
  teamName: string;
  sessionId: string;
  sessionTitle: string;
  category: "team" | "session" | "milestone";
  rating: number;
  comments: string;
  improvements: string;
  createdAt: string;
}

export interface MentorAnalyticsData {
  overview: {
    totalSessionsConducted: number;
    totalMentoringHours: number;
    upcomingSessions: number;
    completedSessions: number;
    cancelledSessions: number;
    teamsMentored: number;
    totalFeedbackCount: number;
    averageRating: number;
  };
  ratingDistribution: { rating: number; count: number }[];
  teamProgressOverview: {
    teamId: string;
    teamName: string;
    projectTitle: string;
    status: TeamHealthStatus;
    progressPercent: number;
    completedMilestones: number;
    totalMilestones: number;
    feedbackCount: number;
  }[];
  sessionHistory: {
    id: string;
    title: string;
    sessionType: MentoringSessionType;
    status: MentoringSessionStatus;
    scheduledAt: string;
    durationMinutes: number;
    teamNames: string[];
  }[];
}
