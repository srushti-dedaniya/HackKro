export type DriveStatus = 'Active' | 'Closed' | 'Upcoming';
export type ApplicationStatus = 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected';

export interface PlacementDashboardStats {
  totalStudents: number;
  activeDrives: number;
  totalApplications: number;
  placedStudents: number;
}

export interface PlacementDrive {
  id: string;
  _id?: string;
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
  applicationsCount?: number;
  selectedCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RecentPlacementActivity {
  id: string;
  studentName: string;
  studentEmail: string;
  companyName: string;
  jobTitle: string;
  status: ApplicationStatus;
  updatedAt: string;
}

export interface PlacementDashboardData {
  stats: PlacementDashboardStats;
  recentDrives: PlacementDrive[];
  upcomingDeadlines: PlacementDrive[];
  recentActivities: RecentPlacementActivity[];
}

export interface PlacementApplicationItem {
  id: string;
  driveId: string;
  companyName: string;
  jobTitle: string;
  packageCtc: string;
  driveStatus: DriveStatus;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentBranch: string;
  studentCgpa: number;
  graduationYear: string;
  studentSkills: string[];
  resumeUrl?: string;
  status: ApplicationStatus;
  notes: string;
  appliedAt: string;
  updatedAt: string;
}

export interface StudentCandidate {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  college: string;
  branch: string;
  graduationYear: string;
  academicYear: string;
  cgpa: number;
  skills: string[];
  placementStatus: 'Placed' | 'Unplaced';
  placedCompany?: string;
  placedRole?: string;
  placedPackage?: string;
  resumeUrl?: string;
  links?: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
  applicationsCount: number;
}

export interface StudentDetailResponse {
  student: StudentCandidate;
  applications: {
    id: string;
    driveId: string;
    companyName: string;
    jobTitle: string;
    packageCtc: string;
    status: ApplicationStatus;
    notes: string;
    appliedAt: string;
  }[];
}

export interface CompanyWisePlacement {
  companyName: string;
  hiredCount: number;
  packages: string[];
  roles: string[];
}

export interface PlacementReportData {
  summary: {
    totalEligibleStudents: number;
    placedStudents: number;
    unplacedStudents: number;
    placementPercentage: number;
  };
  companyWisePlacements: CompanyWisePlacement[];
  students: {
    id: string;
    fullName: string;
    email: string;
    branch: string;
    graduationYear: string;
    cgpa: number;
    placementStatus: 'Placed' | 'Unplaced';
    placedCompany: string;
    placedRole: string;
    placedPackage: string;
  }[];
}
