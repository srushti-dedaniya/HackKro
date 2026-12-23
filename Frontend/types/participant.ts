export type CategoryType = 'hackathon' | 'ideathon' | 'hiring' | 'workshop';
export type OpportunityStatus = 'open' | 'ongoing' | 'closed' | 'closing-soon' | 'upcoming';
export type ModeType = 'Online' | 'Offline' | 'Hybrid';

export interface RoundInfo {
  name: string;
  date: string;
  description: string;
  status: 'upcoming' | 'active' | 'completed';
}

export interface PrizeInfo {
  position: string;
  reward: string;
}

export interface Opportunity {
  id: string;
  title: string;
  organizer: string;
  category: CategoryType;
  mode: ModeType;
  location: string;
  status: OpportunityStatus;
  banner: 'blue' | 'indigo' | 'emerald' | 'amber';
  registrationDeadline: string;
  startDate: string;
  endDate: string;
  prize: string;
  teamSize: { min: number; max: number } | null;
  description: string;
  eligibility: string[];
  tags: string[];
  rounds: RoundInfo[];
  prizes: PrizeInfo[];
  instructions: string[];
}

export interface Certificate {
  id: string;
  title: string;
  event: string;
  issuedAt: string;
  credentialUrl?: string;
}

export interface AvailabilitySlot {
  day: string;
  timeRange: string;
}

export interface EmailPreferences {
  sessions: boolean;
  assignments: boolean;
  teamUpdates: boolean;
  announcements: boolean;
  feedback: boolean;
}

export interface ParticipantProfile {
  id: string;
  role?: 'participant' | 'judge' | 'placement_officer' | 'mentor' | 'admin';
  fullName: string;
  email: string;
  phone?: string;
  college?: string;
  course?: string;
  year?: string;
  designation?: string;
  organization?: string;
  expertiseAreas?: string[];
  experienceYears?: number;
  availabilityStatus?: 'Available' | 'Busy' | 'Offline';
  availabilitySlots?: AvailabilitySlot[];
  bio?: string;
  skills: string[];
  points: number;
  badges: string[];
  certificates: Certificate[];
  resumeUrl?: string;
  links: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
  emailPreferences?: EmailPreferences;
}

export interface AssignedTask {
  id: string;
  title: string;
  description: string;
  instructions: string;
  resourceUrl: string;
  dueDate: string;
  opportunityId?: string;
  teamId?: string;
  teamName?: string;
  assignedByName: string;
  assignedByRole: 'mentor' | 'admin';
  status: 'active' | 'completed' | 'cancelled';
  cancelReason?: string;
  createdAt: string;
}

export interface Registration {
  id: string;
  opportunityId: string;
  teamId?: string;
  passId: string;
  registeredAt: string;
  status: 'registered' | 'completed' | 'withdrawn';
  currentRound: number;
  roundStatuses: ('upcoming' | 'active' | 'completed' | 'selected' | 'rejected')[];
  opportunity?: Opportunity;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'leader' | 'member';
}

export interface Team {
  id: string;
  name: string;
  opportunityId: string;
  opportunityTitle?: string;
  code: string;
  maxSize: number;
  leaderId: string;
  createdAt: string;
  members: TeamMember[];
}

export interface TeamInvitation {
  id: string;
  teamId: string;
  teamName: string;
  opportunityTitle: string;
  from: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface Submission {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  round: string;
  submittedAt: string;
  type: 'link' | 'file';
  value: string;
  status: 'submitted' | 'review' | 'selected' | 'shortlisted' | 'rejected';
  feedback?: string;
}

export interface ParticipantNotification {
  id: string;
  type: 'registration' | 'round' | 'reminder' | 'update';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

