"use client";

import * as React from "react";
import {
  Search,
  Users,
  GraduationCap,
  Loader2,
  AlertCircle,
  Eye,
  ExternalLink,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  discoverPlacementStudents,
  getPlacementStudentDetail,
} from "@/lib/placement/api";
import { StudentCandidate, StudentDetailResponse } from "@/types/placement";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function PlacementCandidateDiscoveryPage() {
  const [students, setStudents] = React.useState<StudentCandidate[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [search, setSearch] = React.useState("");
  const [branch, setBranch] = React.useState("");
  const [academicYear, setAcademicYear] = React.useState("");
  const [minCgpa, setMinCgpa] = React.useState("");
  const [skills, setSkills] = React.useState("");
  const [placementStatus, setPlacementStatus] = React.useState("all");

  const [detail, setDetail] = React.useState<StudentDetailResponse | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  const loadCandidates = React.useCallback(async () => {
    setError("");
    try {
      const data = await discoverPlacementStudents({
        search,
        branch,
        academicYear,
        minCgpa,
        skills,
        placementStatus,
      });
      setStudents(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load college candidates.");
    } finally {
      setLoading(false);
    }
  }, [search, branch, academicYear, minCgpa, skills, placementStatus]);

  React.useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const handleClearFilters = () => {
    setSearch("");
    setBranch("");
    setAcademicYear("");
    setMinCgpa("");
    setSkills("");
    setPlacementStatus("all");
  };

  const handleOpenProfile = async (id: string) => {
    try {
      const res = await getPlacementStudentDetail(id);
      setDetail(res);
      setDetailOpen(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load student profile.");
    }
  };

  const hasFilters = Boolean(
    search || branch || academicYear || minCgpa || skills || placementStatus !== "all"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Candidate Discovery &amp; Filtering
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Search registered college students by branch, academic year, CGPA, technical skills, and placement status.
          </p>
        </div>

        {hasFilters && (
          <Button onClick={handleClearFilters} variant="outline" size="sm" className="w-fit">
            <X className="h-3.5 w-3.5 mr-1.5" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Multi-Filter Bar */}
      <Card className="p-4 border-slate-200/90 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search student name, email, or college..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          <Input
            placeholder="Filter by Branch (e.g. Computer Science, IT, ECE)"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="h-9 text-sm"
          />

          <Input
            placeholder="Academic / Grad Year (e.g. Final Year, 2026)"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="h-9 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            type="number"
            step="0.1"
            min={0}
            max={10}
            placeholder="Minimum CGPA (e.g. 8.0)"
            value={minCgpa}
            onChange={(e) => setMinCgpa(e.target.value)}
            className="h-9 text-sm"
          />

          <Input
            placeholder="Skills (comma separated, e.g. React, Python)"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            className="h-9 text-sm"
          />

          <select
            value={placementStatus}
            onChange={(e) => setPlacementStatus(e.target.value)}
            aria-label="Filter by placement status"
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">All Placement Statuses</option>
            <option value="Placed">Placed</option>
            <option value="Unplaced">Unplaced</option>
          </select>
        </div>
      </Card>

      {/* Candidate Cards */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : students.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Matching Students Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            Try loosening your CGPA, branch, or skills filter criteria.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {students.map((st) => (
            <Card
              key={st.id}
              className="p-5 border-slate-200/90 flex flex-col justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{st.fullName}</h2>
                    <p className="text-xs text-slate-500">{st.email}</p>
                  </div>
                  <Badge variant={st.placementStatus === "Placed" ? "success" : "muted"}>
                    {st.placementStatus}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="flex items-center gap-1 font-medium text-slate-800">
                    <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                    {st.branch}
                  </span>
                  <span>·</span>
                  <span>CGPA: <strong>{st.cgpa}</strong></span>
                  <span>·</span>
                  <span>{st.academicYear} {st.graduationYear ? `(${st.graduationYear})` : ""}</span>
                </div>

                {st.placementStatus === "Placed" && st.placedCompany && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    Placed at {st.placedCompany} · {st.placedRole} ({st.placedPackage})
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {st.skills.slice(0, 6).map((sk) => (
                    <Badge key={sk} variant="outline" className="text-[11px]">
                      {sk}
                    </Badge>
                  ))}
                  {st.skills.length > 6 && (
                    <Badge variant="muted" className="text-[11px]">
                      +{st.skills.length - 6} more
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  {st.applicationsCount} Drive Application{st.applicationsCount === 1 ? "" : "s"}
                </span>
                <Button size="sm" variant="outline" onClick={() => handleOpenProfile(st.id)}>
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  View Student Profile
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Student Profile Modal */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="text-lg font-bold text-slate-900">
                    {detail.student.fullName}
                  </DialogTitle>
                  <Badge
                    variant={detail.student.placementStatus === "Placed" ? "success" : "muted"}
                  >
                    {detail.student.placementStatus}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-slate-500">
                  {detail.student.email} · {detail.student.college || "HackKro Campus"}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2 text-xs">
                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <div>
                    <span className="text-slate-500">Branch:</span>{" "}
                    <strong>{detail.student.branch}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">CGPA:</span>{" "}
                    <strong>{detail.student.cgpa}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Academic Year:</span>{" "}
                    <strong>{detail.student.academicYear}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Graduation Year:</span>{" "}
                    <strong>{detail.student.graduationYear || "N/A"}</strong>
                  </div>
                </div>

                {detail.student.skills.length > 0 && (
                  <div>
                    <p className="font-bold text-slate-800 mb-1.5">Technical Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.student.skills.map((s) => (
                        <Badge key={s} variant="outline">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {(detail.student.resumeUrl ||
                  detail.student.links?.github ||
                  detail.student.links?.linkedin) && (
                  <div className="flex flex-wrap gap-2">
                    {detail.student.resumeUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={detail.student.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Resume <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    )}
                    {detail.student.links?.github && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={detail.student.links.github}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          GitHub <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    )}
                    {detail.student.links?.linkedin && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={detail.student.links.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          LinkedIn <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    )}
                  </div>
                )}

                <div>
                  <p className="font-bold text-slate-800 mb-2">Placement Application History</p>
                  {detail.applications.length === 0 ? (
                    <p className="text-slate-500 italic">No drive applications recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.applications.map((app) => (
                        <div
                          key={app.id}
                          className="rounded-lg border border-slate-200/80 p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {app.companyName} — {app.jobTitle}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {app.packageCtc} · Applied {formatDate(app.appliedAt)}
                            </p>
                          </div>
                          <Badge
                            variant={
                              app.status === "Selected"
                                ? "success"
                                : app.status === "Rejected"
                                ? "destructive"
                                : "info"
                            }
                          >
                            {app.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
