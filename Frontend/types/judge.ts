export type EvaluationStatus = 'pending' | 'draft' | 'final';
export type ReviewDecision = 'review' | 'shortlisted' | 'rejected';

export interface JudgeDashboardSummary {
  totalAssignedEvents: number;
  assignedRoundsCount: number;
  totalAssignedSubmissions: number;
  pendingReviews: number;
  draftEvaluations: number;
  completedEvaluations: number;
  upcomingDeadlinesCount: number;
}

export interface AssignedEventItem {
  assignmentId: string;
  opportunityId: string;
  title: string;
  organizer: string;
  category: string;
  mode: string;
  description: string;
  round: string;
  evaluationDeadline: string;
  status: 'upcoming' | 'active' | 'completed';
  totalSubmissions: number;
  pendingReviews: number;
  draftReviews: number;
  completedReviews: number;
}

export interface JudgeSubmissionItem {
  id: string;
  submissionCode: string;
  opportunityId: string;
  opportunityTitle: string;
  round: string;
  teamName?: string | null;
  participationType?: 'Team' | 'Individual';
  submitterLabel: string;
  isBlind: boolean;
  type: 'link' | 'file';
  value: string;
  notes: string;
  reviewStatus: 'submitted' | 'review' | 'selected' | 'shortlisted' | 'rejected';
  evaluationStatus: EvaluationStatus;
  myEvaluationId: string | null;
  myTotalScore: number | null;
  maxPossibleScore: number | null;
  submittedAt: string;
}

export interface RecentEvaluationActivityItem {
  id: string;
  submissionId: string;
  submissionCode: string;
  teamName?: string | null;
  submitterLabel?: string | null;
  opportunityId: string;
  eventTitle: string;
  round: string;
  totalScore: number;
  maxPossibleScore: number;
  status: 'draft' | 'final';
  reviewDecision?: ReviewDecision;
  updatedAt: string;
  submittedAt?: string;
}

export interface JudgeDashboardData {
  summary: JudgeDashboardSummary;
  assignedEvents: AssignedEventItem[];
  upcomingDeadlines: AssignedEventItem[];
  pendingSubmissions: JudgeSubmissionItem[];
  recentActivity: RecentEvaluationActivityItem[];
}

export interface RubricCriterion {
  key: string;
  title: string;
  description: string;
  maxScore: number;
  required: boolean;
}

export interface JudgeRubric {
  id: string;
  version: number;
  source: 'development_default' | 'organizer_configured';
  isBlind: boolean;
  totalMaxScore: number;
  criteria: RubricCriterion[];
}

export interface CriterionScoreRecord {
  criterionKey: string;
  title: string;
  maxScore: number;
  score: number;
}

export interface EvaluationAuditEntry {
  action: 'draft_saved' | 'final_submitted';
  by: string;
  at: string;
  note?: string;
}

export interface EvaluationRecord {
  _id?: string;
  id: string;
  submissionId: string;
  submissionCode?: string;
  teamName?: string | null;
  submitterLabel?: string | null;
  opportunityId: string;
  eventTitle?: string;
  round: string;
  judgeId: string;
  criteriaScores: CriterionScoreRecord[];
  totalScore: number;
  maxPossibleScore: number;
  feedback: string;
  reviewDecision?: ReviewDecision;
  status: 'draft' | 'final';
  rubricSnapshot?: {
    version: number;
    source: string;
    criteria: {
      key: string;
      title: string;
      maxScore: number;
      required: boolean;
    }[];
  };
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  auditLogs?: EvaluationAuditEntry[];
}

export interface JudgeSubmissionDetail {
  submission: JudgeSubmissionItem;
  assignment: {
    id: string;
    evaluationDeadline: string;
    status: 'upcoming' | 'active' | 'completed';
  };
  event: {
    id: string;
    title: string;
    organizer: string;
    category: string;
    mode: string;
  } | null;
  rubric: JudgeRubric | null;
  myEvaluation: EvaluationRecord | null;
}
