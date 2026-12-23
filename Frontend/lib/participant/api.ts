import {
  Opportunity,
  ParticipantProfile,
  Registration,
  Submission,
  Team,
  TeamInvitation,
  ParticipantNotification,
  AssignedTask,
} from '@/types/participant';
import {
  INITIAL_OPPORTUNITIES,
} from '@/data/mock/mock-data';

export const CONFIG = {
  appName: 'HackKro Participant Dashboard',
  version: '1.0.0',
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// In-memory caches scoped strictly to the active authenticated session
let memoryProfile: ParticipantProfile = {
  id: '',
  fullName: '',
  email: '',
  skills: [],
  points: 0,
  badges: [],
  certificates: [],
  links: {},
};
let memoryOpportunities: Opportunity[] = [...INITIAL_OPPORTUNITIES];
let memoryRegistrations: Registration[] = [];
let memoryTeams: Team[] = [];
let memoryInvitations: TeamInvitation[] = [];
let memorySubmissions: Submission[] = [];
let memoryNotifications: ParticipantNotification[] = [];

function notifyListeners() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('hk_storage_update'));
  }
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  return json.data !== undefined ? json.data : json;
}

// --- AUTHENTICATION ---

export async function signup(data: {
  role?: 'participant' | 'judge' | 'placement_officer' | 'mentor';
  fullName: string;
  email: string;
  password: string;
  confirmPassword?: string;
  college?: string;
  course?: string;
  graduationYear?: string;
  designation?: string;
  organization?: string;
  phone?: string;
}): Promise<{ participant: any; message: string }> {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Registration failed. Please check your details.');
  }

  return json;
}

export async function login(credentials: {
  email: string;
  password: string;
  role?: 'participant' | 'judge' | 'placement_officer' | 'mentor' | 'admin';
}): Promise<{ participant: ParticipantProfile; token?: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
    credentials: 'include',
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'Invalid email address or password.');
  }

  notifyListeners();
  return json.data;
}

export async function logout(): Promise<void> {
  await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {});

  memoryProfile = {
    id: '',
    fullName: '',
    email: '',
    skills: [],
    points: 0,
    badges: [],
    certificates: [],
    links: {},
  };
  memoryRegistrations = [];
  memoryTeams = [];
  memoryInvitations = [];
  memorySubmissions = [];
  memoryNotifications = [];

  notifyListeners();
}

export async function getMe(): Promise<ParticipantProfile | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      credentials: 'include',
    });

    if (!res.ok) return null;

    const json = await res.json();
    const data = json.data?.participant;
    if (!data) return null;

    return {
      id: data.id || data._id,
      role: data.role || 'participant',
      fullName: data.fullName,
      email: data.email,
      phone: data.phone || '',
      college: data.college || '',
      course: data.course || '',
      year: data.graduationYear || data.year || '',
      designation: data.designation || '',
      organization: data.organization || '',
      bio: data.bio || '',
      skills: Array.isArray(data.skills) ? data.skills : [],
      points: typeof data.points === 'number' ? data.points : 0,
      badges: Array.isArray(data.badges) ? data.badges : ['Student Hacker'],
      certificates: Array.isArray(data.certificates) ? data.certificates : [],
      resumeUrl: data.resumeUrl || '',
      links: data.links || {},
      emailPreferences: data.emailPreferences || {
        sessions: true,
        assignments: true,
        teamUpdates: true,
        announcements: true,
        feedback: true,
      },
    };
  } catch {
    return null;
  }
}

// --- PROFILE ---

export function calculateProfileStrength(profile: ParticipantProfile): {
  percent: number;
  missing: string[];
} {
  const fields = [
    { name: 'Full Name', valid: Boolean(profile.fullName && profile.fullName.trim().length > 2) },
    { name: 'Email Address', valid: Boolean(profile.email && profile.email.includes('@')) },
    { name: 'Phone Number', valid: Boolean(profile.phone && profile.phone.trim().length > 5) },
    { name: 'College / University', valid: Boolean(profile.college && profile.college.trim().length > 2) },
    { name: 'Course & Year', valid: Boolean(profile.course && profile.year) },
    { name: 'Bio & Summary', valid: Boolean(profile.bio && profile.bio.trim().length > 10) },
    { name: 'Technical Skills', valid: Boolean(profile.skills && profile.skills.length >= 3) },
    { name: 'Resume Link', valid: Boolean(profile.resumeUrl && profile.resumeUrl.startsWith('http')) },
    { name: 'GitHub Link', valid: Boolean(profile.links?.github && profile.links.github.startsWith('http')) },
    { name: 'LinkedIn Link', valid: Boolean(profile.links?.linkedin && profile.links.linkedin.startsWith('http')) },
  ];

  const completed = fields.filter((f) => f.valid).length;
  const missing = fields.filter((f) => !f.valid).map((f) => f.name);
  const percent = Math.round((completed / fields.length) * 100);

  return { percent, missing };
}

export async function getProfile(): Promise<ParticipantProfile> {
  try {
    const data = await apiFetch<any>('/participants/profile');
    if (data) {
      memoryProfile = {
        id: data.id || data._id || memoryProfile.id,
        fullName: data.fullName || memoryProfile.fullName,
        email: data.email || memoryProfile.email,
        phone: data.phone || memoryProfile.phone,
        college: data.college || memoryProfile.college,
        course: data.course || memoryProfile.course,
        year: data.graduationYear || data.year || memoryProfile.year,
        bio: data.bio || memoryProfile.bio,
        skills: Array.isArray(data.skills) ? data.skills : memoryProfile.skills,
        points: typeof data.points === 'number' ? data.points : memoryProfile.points,
        badges: Array.isArray(data.badges) ? data.badges : memoryProfile.badges,
        certificates: Array.isArray(data.certificates) ? data.certificates : memoryProfile.certificates,
        resumeUrl: data.resumeUrl || memoryProfile.resumeUrl,
        links: data.links || memoryProfile.links,
        emailPreferences: data.emailPreferences || memoryProfile.emailPreferences || {
          sessions: true,
          assignments: true,
          teamUpdates: true,
          announcements: true,
          feedback: true,
        },
      };
      return memoryProfile;
    }
    return memoryProfile;
  } catch {
    return { ...memoryProfile };
  }
}

export async function updateProfile(updates: Partial<ParticipantProfile>): Promise<ParticipantProfile> {
  try {
    const data = await apiFetch<any>('/participants/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    memoryProfile = { ...memoryProfile, ...(data || updates) };
    notifyListeners();
    return memoryProfile;
  } catch {
    memoryProfile = { ...memoryProfile, ...updates };
    notifyListeners();
    return { ...memoryProfile };
  }
}

// --- OPPORTUNITIES ---
export async function getOpportunities(params?: {
  search?: string;
  category?: string;
  status?: string;
  mode?: string;
}): Promise<Opportunity[]> {
  try {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category && params.category !== 'all') query.append('category', params.category);
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    if (params?.mode && params.mode !== 'all') query.append('mode', params.mode);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const raw = await apiFetch<any>(`/opportunities${qs}`);
    const data = Array.isArray(raw) ? raw : raw?.opportunities;
    if (Array.isArray(data) && data.length > 0) {
      memoryOpportunities = data.map((o) => ({
        id: o.id || o._id,
        title: o.title,
        organizer: o.organizer,
        category: (o.category?.toLowerCase() || 'hackathon') as Opportunity['category'],
        mode: (o.mode || 'Online') as Opportunity['mode'],
        location: o.location || 'Online',
        status: (o.status || 'open') as Opportunity['status'],
        banner: (o.banner || 'blue') as Opportunity['banner'],
        registrationDeadline: o.registrationDeadline,
        startDate: o.startDate,
        endDate: o.endDate,
        prize: o.prize || 'Prizes & Recognition',
        teamSize: o.teamSize || null,
        description: o.description || '',
        eligibility: Array.isArray(o.eligibility) ? o.eligibility : [],
        tags: Array.isArray(o.tags) ? o.tags : [],
        rounds: Array.isArray(o.rounds) ? o.rounds : [],
        prizes: Array.isArray(o.prizes) ? o.prizes : [],
        instructions: Array.isArray(o.instructions) ? o.instructions : [],
      }));
      return memoryOpportunities;
    }
    return memoryOpportunities;
  } catch {
    let filtered = [...memoryOpportunities];
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          o.organizer.toLowerCase().includes(q)
      );
    }
    if (params?.category && params.category !== 'all') {
      filtered = filtered.filter((o) => o.category.toLowerCase() === params.category!.toLowerCase());
    }
    if (params?.status && params.status !== 'all') {
      filtered = filtered.filter((o) => o.status.toLowerCase() === params.status!.toLowerCase());
    }
    if (params?.mode && params.mode !== 'all') {
      filtered = filtered.filter((o) => o.mode.toLowerCase() === params.mode!.toLowerCase());
    }
    return filtered;
  }
}

export async function getOpportunityById(id: string): Promise<Opportunity | null> {
  try {
    const opps = await getOpportunities();
    const found = opps.find((o) => o.id === id);
    if (found) return found;

    const o = await apiFetch<any>(`/opportunities/${id}`);
    if (o) {
      return {
        id: o.id || o._id,
        title: o.title,
        organizer: o.organizer,
        category: (o.category?.toLowerCase() || 'hackathon') as Opportunity['category'],
        mode: (o.mode || 'Online') as Opportunity['mode'],
        location: o.location || 'Online',
        status: (o.status || 'open') as Opportunity['status'],
        banner: (o.banner || 'blue') as Opportunity['banner'],
        registrationDeadline: o.registrationDeadline,
        startDate: o.startDate,
        endDate: o.endDate,
        prize: o.prize || 'Prizes & Recognition',
        teamSize: o.teamSize || null,
        description: o.description || '',
        eligibility: Array.isArray(o.eligibility) ? o.eligibility : [],
        tags: Array.isArray(o.tags) ? o.tags : [],
        rounds: Array.isArray(o.rounds) ? o.rounds : [],
        prizes: Array.isArray(o.prizes) ? o.prizes : [],
        instructions: Array.isArray(o.instructions) ? o.instructions : [],
      };
    }
    return null;
  } catch {
    return memoryOpportunities.find((o) => o.id === id) || null;
  }
}

// --- REGISTRATIONS ---
export async function getMyRegistrations(): Promise<Registration[]> {
  try {
    const data = await apiFetch<any[]>('/registrations/my');
    if (Array.isArray(data)) {
      memoryRegistrations = data.map((r) => {
        const opp = memoryOpportunities.find((o) => o.id === r.opportunityId);
        return {
          id: r.id || r._id,
          opportunityId: r.opportunityId,
          teamId: r.teamId,
          passId: r.passId || r.registrationId || `HK-PASS-${Math.floor(1000 + Math.random() * 9000)}`,
          registeredAt: r.registeredAt || new Date().toISOString(),
          status: (r.status?.toLowerCase() || 'registered') as Registration['status'],
          currentRound: typeof r.currentRound === 'number' ? r.currentRound : 0,
          roundStatuses: Array.isArray(r.roundStatuses)
            ? r.roundStatuses
            : ['upcoming', 'upcoming', 'upcoming'],
          opportunity: opp,
        };
      });
      return memoryRegistrations;
    }
    return memoryRegistrations;
  } catch {
    return memoryRegistrations.map((r) => ({
      ...r,
      opportunity: memoryOpportunities.find((o) => o.id === r.opportunityId),
    }));
  }
}

export async function registerForOpportunity(params: {
  opportunityId: string;
  teamOption?: string;
  teamName?: string;
  inviteCode?: string;
}): Promise<{ registration: Registration; team?: Team }> {
  const participationType = params.teamOption === 'solo' ? 'solo' : 'team';
  const payload = {
    opportunityId: params.opportunityId,
    participationType,
    teamName: params.teamOption === 'create' ? params.teamName : undefined,
    inviteCode: params.teamOption === 'join' ? params.inviteCode : undefined,
  };

  const res = await apiFetch<any>('/registrations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const regRecord = res.registration || res;
  const opp = memoryOpportunities.find((o) => o.id === params.opportunityId);
  const newReg: Registration = {
    id: regRecord.id || regRecord._id || `reg-${Date.now()}`,
    opportunityId: params.opportunityId,
    teamId: regRecord.teamId || res.team?._id,
    passId: regRecord.passId || regRecord.registrationId || `HK-REG-${Math.floor(100000 + Math.random() * 900000)}`,
    registeredAt: regRecord.registeredAt || new Date().toISOString(),
    status: 'registered',
    currentRound: 0,
    roundStatuses: ['upcoming', 'upcoming', 'upcoming'],
    opportunity: opp,
  };

  memoryRegistrations = [newReg, ...memoryRegistrations.filter((r) => r.opportunityId !== params.opportunityId)];
  notifyListeners();
  return { registration: newReg, team: res.team };
}

export async function cancelRegistration(id: string): Promise<boolean> {
  try {
    await apiFetch(`/registrations/${id}/cancel`, { method: 'POST' });
    memoryRegistrations = memoryRegistrations.map((r) =>
      r.id === id ? { ...r, status: 'withdrawn' } : r
    );
    notifyListeners();
    return true;
  } catch {
    memoryRegistrations = memoryRegistrations.map((r) =>
      r.id === id ? { ...r, status: 'withdrawn' } : r
    );
    notifyListeners();
    return true;
  }
}

// --- TEAMS ---
export async function getMyTeams(): Promise<Team[]> {
  try {
    const data = await apiFetch<any[]>('/teams/my');
    if (Array.isArray(data)) {
      memoryTeams = data.map((t) => {
        const opp = memoryOpportunities.find((o) => o.id === t.opportunityId);
        return {
          id: t.id || t._id,
          name: t.name,
          opportunityId: t.opportunityId,
          opportunityTitle: t.opportunityTitle || opp?.title,
          code: t.code || t.joinCode || 'HK-TEAM-01',
          maxSize: t.maxSize || t.maxMembers || 4,
          leaderId: t.leaderId || memoryProfile.id,
          createdAt: t.createdAt || new Date().toISOString(),
          members: (t.members || []).map((m: any) => ({
            id: m.id || m.participantId || m._id || `m-${Math.random()}`,
            name: m.name || 'Team Member',
            email: m.email || '',
            role: (m.role?.toLowerCase() === 'leader' ? 'leader' : 'member') as 'leader' | 'member',
          })),
        };
      });
      return memoryTeams;
    }
    return memoryTeams;
  } catch {
    return [...memoryTeams];
  }
}

export async function createTeam(params: { opportunityId: string; name: string }): Promise<Team> {
  try {
    const res = await apiFetch<any>('/teams', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    const opp = memoryOpportunities.find((o) => o.id === params.opportunityId);
    const newTeam: Team = {
      id: res.id || res._id || `team-${Date.now()}`,
      name: res.name || params.name,
      opportunityId: params.opportunityId,
      opportunityTitle: opp?.title || 'Team Competition',
      code: res.code || res.joinCode || `HK-${params.name.slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`,
      maxSize: res.maxSize || 4,
      leaderId: memoryProfile.id,
      createdAt: new Date().toISOString(),
      members: [
        {
          id: memoryProfile.id,
          name: memoryProfile.fullName,
          email: memoryProfile.email,
          role: 'leader',
        },
      ],
    };
    memoryTeams = [newTeam, ...memoryTeams];
    notifyListeners();
    return newTeam;
  } catch {
    const opp = memoryOpportunities.find((o) => o.id === params.opportunityId);
    const code = `HK-${params.name.slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;
    const newTeam: Team = {
      id: `team-${Date.now()}`,
      name: params.name,
      opportunityId: params.opportunityId,
      opportunityTitle: opp?.title || 'Team Competition',
      code,
      maxSize: 4,
      leaderId: memoryProfile.id,
      createdAt: new Date().toISOString(),
      members: [
        {
          id: memoryProfile.id,
          name: memoryProfile.fullName,
          email: memoryProfile.email,
          role: 'leader',
        },
      ],
    };
    memoryTeams = [newTeam, ...memoryTeams];
    notifyListeners();
    return newTeam;
  }
}

export async function joinTeamByCode(code: string): Promise<Team> {
  try {
    const res = await apiFetch<any>('/teams/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    const updatedTeam: Team = {
      id: res.id || res._id,
      name: res.name,
      opportunityId: res.opportunityId,
      opportunityTitle: res.opportunityTitle,
      code: res.code || res.joinCode || code,
      maxSize: res.maxSize || 4,
      leaderId: res.leaderId,
      createdAt: res.createdAt || new Date().toISOString(),
      members: (res.members || []).map((m: any) => ({
        id: m.id || m.participantId || m._id,
        name: m.name,
        email: m.email,
        role: m.role?.toLowerCase() === 'leader' ? 'leader' : 'member',
      })),
    };
    memoryTeams = [updatedTeam, ...memoryTeams.filter((t) => t.id !== updatedTeam.id)];
    notifyListeners();
    return updatedTeam;
  } catch {
    const clean = code.trim().toLowerCase();
    const team = memoryTeams.find((t) => t.code.toLowerCase() === clean);
    if (!team) throw new Error('Invalid team invite code. Please check and try again.');

    if (team.members.length >= team.maxSize) {
      throw new Error('This team is already at maximum capacity.');
    }

    if (!team.members.some((m) => m.id === memoryProfile.id)) {
      team.members.push({
        id: memoryProfile.id,
        name: memoryProfile.fullName,
        email: memoryProfile.email,
        role: 'member',
      });
    }

    notifyListeners();
    return team;
  }
}

export async function getTeamInvitations(): Promise<TeamInvitation[]> {
  try {
    const data = await apiFetch<any[]>('/teams/invitations/my');
    if (Array.isArray(data)) {
      memoryInvitations = data.map((inv) => ({
        id: inv.id || inv._id,
        teamId: inv.teamId,
        teamName: inv.teamName,
        opportunityTitle: inv.opportunityTitle || 'HackKro Opportunity',
        from: inv.from || inv.inviterName || 'Organizer',
        createdAt: inv.createdAt || new Date().toISOString(),
        status: (inv.status?.toLowerCase() || 'pending') as TeamInvitation['status'],
      }));
      return memoryInvitations;
    }
    return memoryInvitations;
  } catch {
    return [...memoryInvitations];
  }
}

export async function respondToInvitation(invitationId: string, accept: boolean): Promise<boolean> {
  try {
    await apiFetch(`/teams/invitations/${invitationId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ accept }),
    });
    memoryInvitations = memoryInvitations.map((inv) =>
      inv.id === invitationId ? { ...inv, status: accept ? 'accepted' : 'declined' } : inv
    );
    notifyListeners();
    return true;
  } catch {
    memoryInvitations = memoryInvitations.map((inv) =>
      inv.id === invitationId ? { ...inv, status: accept ? 'accepted' : 'declined' } : inv
    );
    notifyListeners();
    return true;
  }
}

// --- SUBMISSIONS ---
export async function getMySubmissions(): Promise<Submission[]> {
  try {
    const data = await apiFetch<any[]>('/submissions/my');
    if (Array.isArray(data)) {
      memorySubmissions = data.map((s) => ({
        id: s.id || s._id,
        opportunityId: s.opportunityId,
        opportunityTitle: s.opportunityTitle || 'HackKro Submission',
        round: s.round || s.projectTitle || 'Initial Milestone',
        submittedAt: s.submittedAt || new Date().toISOString(),
        type: (s.type || 'link') as Submission['type'],
        value: s.value || s.repoUrl || s.liveDemoUrl || 'https://github.com',
        status: (s.status?.toLowerCase() || 'submitted') as Submission['status'],
        feedback: s.feedback || s.reviewNotes,
      }));
      return memorySubmissions;
    }
    return memorySubmissions;
  } catch {
    return [...memorySubmissions];
  }
}

export async function createSubmission(params: {
  opportunityId: string;
  round: string;
  type: 'link' | 'file';
  value: string;
  notes?: string;
}): Promise<Submission> {
  const opp = memoryOpportunities.find((o) => o.id === params.opportunityId);
  const res = await apiFetch<any>('/submissions', {
    method: 'POST',
    body: JSON.stringify({
      opportunityId: params.opportunityId,
      round: params.round,
      type: params.type,
      value: params.value,
      notes: params.notes || '',
    }),
  });

  const newSub: Submission = {
    id: res.id || res._id || `sub-${Date.now()}`,
    opportunityId: params.opportunityId,
    opportunityTitle: res.opportunityTitle || opp?.title || 'Competition Deliverable',
    round: res.round || params.round,
    submittedAt: res.submittedAt || new Date().toISOString(),
    type: res.type || params.type,
    value: res.value || params.value,
    status: (res.status || 'submitted') as Submission['status'],
    feedback: res.feedback || 'Awaiting review',
  };

  memorySubmissions = [newSub, ...memorySubmissions];
  notifyListeners();
  return newSub;
}

// --- NOTIFICATIONS ---
export async function getNotifications(): Promise<ParticipantNotification[]> {
  try {
    const data = await apiFetch<any[]>('/notifications');
    if (Array.isArray(data)) {
      memoryNotifications = data.map((n) => ({
        id: n.id || n._id,
        type: (n.type?.toLowerCase() || 'update') as ParticipantNotification['type'],
        title: n.title,
        message: n.message,
        createdAt: n.createdAt || new Date().toISOString(),
        read: Boolean(n.read),
      }));
      return memoryNotifications;
    }
    return memoryNotifications;
  } catch {
    return [...memoryNotifications];
  }
}

export async function markNotificationRead(id: string): Promise<boolean> {
  try {
    await apiFetch(`/notifications/${id}/read`, { method: 'PUT' });
    memoryNotifications = memoryNotifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    notifyListeners();
    return true;
  } catch {
    memoryNotifications = memoryNotifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    notifyListeners();
    return true;
  }
}

export async function markAllNotificationsRead(): Promise<boolean> {
  try {
    await apiFetch('/notifications/mark-all-read', { method: 'PUT' });
    memoryNotifications = memoryNotifications.map((n) => ({ ...n, read: true }));
    notifyListeners();
    return true;
  } catch {
    memoryNotifications = memoryNotifications.map((n) => ({ ...n, read: true }));
    notifyListeners();
    return true;
  }
}

export async function getMyAssignedTasks(): Promise<AssignedTask[]> {
  try {
    const data = await apiFetch<AssignedTask[]>('/participants/assignments');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// Default export wrapper
export const participantApi = {
  signup,
  login,
  logout,
  getMe,
  getProfile,
  updateProfile,
  calculateProfileStrength,
  getOpportunities,
  getOpportunityById,
  getMyRegistrations,
  registerForOpportunity,
  cancelRegistration,
  getMyTeams,
  createTeam,
  joinTeamByCode,
  getTeamInvitations,
  respondToInvitation,
  getMySubmissions,
  createSubmission,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
