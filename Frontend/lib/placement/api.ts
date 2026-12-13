import {
  ApplicationStatus,
  DriveStatus,
  PlacementApplicationItem,
  PlacementDashboardData,
  PlacementDrive,
  PlacementReportData,
  StudentCandidate,
  StudentDetailResponse,
} from '@/types/placement';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function placementFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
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

export async function getPlacementDashboard(): Promise<PlacementDashboardData> {
  return placementFetch<PlacementDashboardData>('/placement/dashboard');
}

export async function listPlacementDrives(params?: {
  search?: string;
  status?: string;
}): Promise<PlacementDrive[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return placementFetch<PlacementDrive[]>(`/placement/drives${qs}`);
}

export async function getPlacementDriveById(id: string): Promise<{
  drive: PlacementDrive;
  applications: any[];
}> {
  return placementFetch(`/placement/drives/${id}`);
}

export async function createPlacementDrive(payload: {
  companyName: string;
  jobTitle: string;
  jobDescription: string;
  jobLocation: string;
  requiredSkills: string[];
  eligibilityCriteria: string;
  eligibleBranches: string[];
  minCgpa: number;
  graduationYear: string;
  packageCtc: string;
  applicationDeadline: string;
  driveDate: string;
  vacancies: number;
  status: DriveStatus;
}): Promise<PlacementDrive> {
  return placementFetch<PlacementDrive>('/placement/drives', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePlacementDrive(
  id: string,
  payload: Partial<PlacementDrive>
): Promise<PlacementDrive> {
  return placementFetch<PlacementDrive>(`/placement/drives/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function closePlacementDrive(id: string): Promise<PlacementDrive> {
  return placementFetch<PlacementDrive>(`/placement/drives/${id}/close`, {
    method: 'PATCH',
  });
}

export async function deletePlacementDrive(id: string): Promise<void> {
  await placementFetch(`/placement/drives/${id}`, {
    method: 'DELETE',
  });
}

export async function listPlacementApplications(params?: {
  driveId?: string;
  status?: string;
  search?: string;
}): Promise<PlacementApplicationItem[]> {
  const query = new URLSearchParams();
  if (params?.driveId && params.driveId !== 'all') query.append('driveId', params.driveId);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  if (params?.search) query.append('search', params.search);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return placementFetch<PlacementApplicationItem[]>(`/placement/applications${qs}`);
}

export async function createPlacementApplication(payload: {
  driveId: string;
  studentId: string;
  notes?: string;
}): Promise<any> {
  return placementFetch('/placement/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePlacementApplicationStatus(
  id: string,
  status: ApplicationStatus,
  notes?: string
): Promise<any> {
  return placementFetch(`/placement/applications/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes }),
  });
}

export async function discoverPlacementStudents(params?: {
  search?: string;
  branch?: string;
  academicYear?: string;
  minCgpa?: string;
  skills?: string;
  placementStatus?: string;
}): Promise<StudentCandidate[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.branch && params.branch !== 'all') query.append('branch', params.branch);
  if (params?.academicYear && params.academicYear !== 'all') {
    query.append('academicYear', params.academicYear);
  }
  if (params?.minCgpa) query.append('minCgpa', params.minCgpa);
  if (params?.skills) query.append('skills', params.skills);
  if (params?.placementStatus && params.placementStatus !== 'all') {
    query.append('placementStatus', params.placementStatus);
  }
  const qs = query.toString() ? `?${query.toString()}` : '';
  return placementFetch<StudentCandidate[]>(`/placement/students${qs}`);
}

export async function getPlacementStudentDetail(id: string): Promise<StudentDetailResponse> {
  return placementFetch<StudentDetailResponse>(`/placement/students/${id}`);
}

export async function getPlacementReports(params?: {
  search?: string;
  status?: string;
}): Promise<PlacementReportData> {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return placementFetch<PlacementReportData>(`/placement/reports${qs}`);
}

export async function downloadPlacementCsv(): Promise<void> {
  const res = await fetch(`${API_BASE}/placement/reports/export`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to export placement CSV report.');
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hackkro-placement-report-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
