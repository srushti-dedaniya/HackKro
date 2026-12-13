"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Eye,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  listPlacementApplications,
  listPlacementDrives,
  updatePlacementApplicationStatus,
  createPlacementApplication,
  discoverPlacementStudents,
} from "@/lib/placement/api";
import {
  ApplicationStatus,
  PlacementApplicationItem,
  PlacementDrive,
  StudentCandidate,
} from "@/types/placement";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

const APPLICATION_STAGES: ApplicationStatus[] = [
  "Applied",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

function getAppBadgeVariant(status: ApplicationStatus) {
  switch (status) {
    case "Selected":
      return "success";
    case "Shortlisted":
    case "Interview":
      return "info";
    case "Rejected":
      return "destructive";
    default:
      return "muted";
  }
}

function ApplicationsContent() {
  const searchParams = useSearchParams();
  const initialDriveId = searchParams.get("driveId") || "all";

  const [applications, setApplications] = React.useState<PlacementApplicationItem[]>([]);
  const [drives, setDrives] = React.useState<PlacementDrive[]>([]);
  const [students, setStudents] = React.useState<StudentCandidate[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [driveId, setDriveId] = React.useState(initialDriveId);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  const [selectedApp, setSelectedApp] = React.useState<PlacementApplicationItem | null>(null);

  // Enroll / Add Application Modal
  const [enrollOpen, setEnrollOpen] = React.useState(false);
  const [enrollDriveId, setEnrollDriveId] = React.useState("");
  const [enrollStudentId, setEnrollStudentId] = React.useState("");
  const [enrollNotes, setEnrollNotes] = React.useState("");
  const [enrolling, setEnrolling] = React.useState(false);
  const [enrollError, setEnrollError] = React.useState("");

  const loadData = React.useCallback(async () => {
    setError("");
    try {
      const [appsData, drivesData, studentsData] = await Promise.all([
        listPlacementApplications({ driveId, status: statusFilter, search }),
        listPlacementDrives(),
        discoverPlacementStudents(),
      ]);
      setApplications(appsData);
      setDrives(drivesData);
      setStudents(studentsData);
    } catch (err: any) {
      setError(err?.message || "Failed to load placement applications.");
    } finally {
      setLoading(false);
    }
  }, [driveId, statusFilter, search]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    setUpdatingId(appId);
    try {
      await updatePlacementApplicationStatus(appId, newStatus);
      toast.success(`Application updated to ${newStatus}`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update application status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const openEnrollModal = () => {
    const activeDrives = drives.filter((d) => d.status !== "Closed");
    setEnrollDriveId(activeDrives[0]?.id || drives[0]?.id || "");
    setEnrollStudentId(students[0]?.id || "");
    setEnrollNotes("");
    setEnrollError("");
    setEnrollOpen(true);
  };

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollError("");
    if (!enrollDriveId || !enrollStudentId) {
      setEnrollError("Please select both a placement drive and a student.");
      return;
    }

    setEnrolling(true);
    try {
      await createPlacementApplication({
        driveId: enrollDriveId,
        studentId: enrollStudentId,
        notes: enrollNotes.trim(),
      });
      toast.success("Student application added successfully!");
      setEnrollOpen(false);
      await loadData();
    } catch (err: any) {
      setEnrollError(err?.message || "Unable to add application.");
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Application Tracking
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Track student applications across campus drives and update hiring round stages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={loadData} variant="outline" size="sm">
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button onClick={openEnrollModal} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />
            Add Application
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200/90 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by student name, email, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <select
          value={driveId}
          onChange={(e) => setDriveId(e.target.value)}
          aria-label="Filter by placement drive"
          className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Placement Drives</option>
          {drives.map((d) => (
            <option key={d.id} value={d.id}>
              {d.companyName} — {d.jobTitle} ({d.status})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by application status"
          className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Status Stages</option>
          {APPLICATION_STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </Card>

      {/* Applications List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : applications.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <FileSpreadsheet className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Applications Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            No student applications match your selected filters.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Card
              key={app.id}
              className="p-4 sm:p-5 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {app.studentName}
                  </h2>
                  <Badge variant={getAppBadgeVariant(app.status)}>{app.status}</Badge>
                  <Badge variant="outline" className="text-[11px]">
                    CGPA: {app.studentCgpa}
                  </Badge>
                </div>

                <p className="text-xs font-semibold text-blue-700">
                  {app.companyName} — {app.jobTitle} ({app.packageCtc})
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>{app.studentEmail}</span>
                  <span>·</span>
                  <span>{app.studentBranch}</span>
                  {app.graduationYear && (
                    <>
                      <span>·</span>
                      <span>Batch {app.graduationYear}</span>
                    </>
                  )}
                  <span>·</span>
                  <span>Applied {formatDate(app.appliedAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={app.status}
                  disabled={updatingId === app.id}
                  onChange={(e) =>
                    handleStatusChange(app.id, e.target.value as ApplicationStatus)
                  }
                  aria-label={`Update status for ${app.studentName}`}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {APPLICATION_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <Button variant="outline" size="sm" onClick={() => setSelectedApp(app)}>
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  Details
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Application Detail Modal */}
      <Dialog open={!!selectedApp} onOpenChange={(o) => !o && setSelectedApp(null)}>
        <DialogContent className="sm:max-w-lg">
          {selectedApp && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="text-lg font-bold text-slate-900">
                    {selectedApp.studentName}
                  </DialogTitle>
                  <Badge variant={getAppBadgeVariant(selectedApp.status)}>
                    {selectedApp.status}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-slate-500">
                  {selectedApp.companyName} · {selectedApp.jobTitle} ({selectedApp.packageCtc})
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div>
                    <span className="text-slate-500">Email:</span>{" "}
                    <strong className="break-all">{selectedApp.studentEmail}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Branch:</span>{" "}
                    <strong>{selectedApp.studentBranch}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">CGPA:</span>{" "}
                    <strong>{selectedApp.studentCgpa}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Applied On:</span>{" "}
                    <strong>{formatDate(selectedApp.appliedAt)}</strong>
                  </div>
                </div>

                {selectedApp.studentSkills.length > 0 && (
                  <div>
                    <p className="font-bold text-slate-800 mb-1">Technical Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedApp.studentSkills.map((sk) => (
                        <Badge key={sk} variant="muted">
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="font-bold text-slate-800 mb-1">Application Notes</p>
                  <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-600">
                    {selectedApp.notes || "No remarks recorded."}
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Enroll / Add Application Modal */}
      <Dialog open={enrollOpen} onOpenChange={setEnrollOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Record Student Application
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Add an eligible college student to an open placement drive. Closed drives and duplicates are rejected.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEnrollSubmit} className="space-y-4 pt-2">
            {enrollError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{enrollError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Placement Drive *</label>
              <select
                value={enrollDriveId}
                onChange={(e) => setEnrollDriveId(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
              >
                {drives.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.companyName} — {d.jobTitle} [{d.status}]
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Student Candidate *</label>
              <select
                value={enrollStudentId}
                onChange={(e) => setEnrollStudentId(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.branch} · CGPA {s.cgpa})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Notes (Optional)</label>
              <Input
                value={enrollNotes}
                onChange={(e) => setEnrollNotes(e.target.value)}
                placeholder="Initial screening notes..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEnrollOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={enrolling}>
                {enrolling ? "Submitting..." : "Submit Application"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PlacementApplicationsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <ApplicationsContent />
    </React.Suspense>
  );
}
