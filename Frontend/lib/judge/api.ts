import {
  AssignedEventItem,
  EvaluationRecord,
  JudgeDashboardData,
  JudgeSubmissionDetail,
  JudgeSubmissionItem,
  ReviewDecision,
} from '@/types/judge';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function judgeFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }

  return json.data !== undefined ? json.data : json;
}

export async function getJudgeDashboard(): Promise<JudgeDashboardData> {
  return judgeFetch<JudgeDashboardData>('/judge/dashboard');
}

export async function getAssignedEvents(params?: {
  search?: string;
  status?: string;
}): Promise<AssignedEventItem[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return judgeFetch<AssignedEventItem[]>(`/judge/events${qs}`);
}

export async function getAssignedSubmissions(params?: {
  search?: string;
  eventId?: string;
  round?: string;
  reviewStatus?: string;
  evaluationStatus?: string;
}): Promise<JudgeSubmissionItem[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.eventId && params.eventId !== 'all') query.append('eventId', params.eventId);
  if (params?.round && params.round !== 'all') query.append('round', params.round);
  if (params?.reviewStatus && params.reviewStatus !== 'all') {
    query.append('reviewStatus', params.reviewStatus);
  }
  if (params?.evaluationStatus && params.evaluationStatus !== 'all') {
    query.append('evaluationStatus', params.evaluationStatus);
  }
  const qs = query.toString() ? `?${query.toString()}` : '';
  return judgeFetch<JudgeSubmissionItem[]>(`/judge/submissions${qs}`);
}

export async function getJudgeSubmissionDetail(
  submissionId: string
): Promise<JudgeSubmissionDetail> {
  return judgeFetch<JudgeSubmissionDetail>(`/judge/submissions/${submissionId}`);
}

export async function saveDraftEvaluation(payload: {
  submissionId: string;
  criteriaScores: { criterionKey: string; score: number }[];
  totalScore?: number;
  feedback?: string;
  reviewDecision?: ReviewDecision;
}): Promise<EvaluationRecord> {
  return judgeFetch<EvaluationRecord>('/judge/evaluations/draft', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitFinalEvaluation(payload: {
  submissionId: string;
  criteriaScores: { criterionKey: string; score: number }[];
  totalScore?: number;
  feedback: string;
  reviewDecision: ReviewDecision;
}): Promise<EvaluationRecord> {
  return judgeFetch<EvaluationRecord>('/judge/evaluations/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getEvaluationHistory(params?: {
  search?: string;
  eventId?: string;
  status?: string;
}): Promise<EvaluationRecord[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.eventId && params.eventId !== 'all') query.append('eventId', params.eventId);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return judgeFetch<EvaluationRecord[]>(`/judge/evaluations/history${qs}`);
}

export async function getEvaluationById(evaluationId: string): Promise<EvaluationRecord> {
  return judgeFetch<EvaluationRecord>(`/judge/evaluations/${evaluationId}`);
}
