"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Edit3,
  Eye,
  Lock,
  Trash2,
  Loader2,
  AlertCircle,
  Briefcase,
  MapPin,
  Calendar,
  Users,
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
  listPlacementDrives,
  createPlacementDrive,
  updatePlacementDrive,
  closePlacementDrive,
  deletePlacementDrive,
} from "@/lib/placement/api";
import { DriveStatus, PlacementDrive } from "@/types/placement";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

const STATUS_FILTERS = ["all", "Active", "Upcoming", "Closed"];

const EMPTY_FORM = {
  companyName: "",
  jobTitle: "",
  jobDescription: "",
  jobLocation: "",
  requiredSkills: "",
  eligibilityCriteria: "",
  eligibleBranches: "CSE, IT, ECE",
  minCgpa: "7.0",
  graduationYear: "2026",
  packageCtc: "",
  applicationDeadline: "",
  driveDate: "",
  vacancies: "5",
  status: "Active" as DriveStatus,
};

export default function PlacementDrivesPage() {
  const [drives, setDrives] = React.useState<PlacementDrive[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  // Create / Edit Dialog
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingDrive, setEditingDrive] = React.useState<PlacementDrive | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // View Details Dialog
  const [viewingDrive, setViewingDrive] = React.useState<PlacementDrive | null>(null);

  // Delete Confirm Dialog
  const [deletingDrive, setDeletingDrive] = React.useState<PlacementDrive | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadDrives = React.useCallback(async () => {
    setError("");
    try {
      const data = await listPlacementDrives({ search, status: statusFilter });
      setDrives(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load placement drives.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    loadDrives();
  }, [loadDrives]);

  const openCreateModal = () => {
    setEditingDrive(null);
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    const twoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0];
    setForm({
      ...EMPTY_FORM,
      applicationDeadline: nextWeek,
      driveDate: twoWeeks,
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (drive: PlacementDrive) => {
    setEditingDrive(drive);
    setForm({
      companyName: drive.companyName,
      jobTitle: drive.jobTitle,
      jobDescription: drive.jobDescription,
      jobLocation: drive.jobLocation,
      requiredSkills: (drive.requiredSkills || []).join(", "),
      eligibilityCriteria: drive.eligibilityCriteria,
      eligibleBranches: (drive.eligibleBranches || []).join(", "),
      minCgpa: String(drive.minCgpa),
      graduationYear: drive.graduationYear,
      packageCtc: drive.packageCtc,
      applicationDeadline: drive.applicationDeadline
        ? new Date(drive.applicationDeadline).toISOString().split("T")[0]
        : "",
      driveDate: drive.driveDate
        ? new Date(drive.driveDate).toISOString().split("T")[0]
        : "",
      vacancies: String(drive.vacancies),
      status: drive.status,
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSaveDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const minCgpa = Number(form.minCgpa);
    const vacancies = Number(form.vacancies);
    const branches = form.eligibleBranches
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const skills = form.requiredSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!form.companyName.trim() || !form.jobTitle.trim()) {
      setFormError("Company Name and Job Title are required.");
      return;
    }
    if (form.jobDescription.trim().length < 10) {
      setFormError("Job Description must be at least 10 characters.");
      return;
    }
    if (branches.length === 0) {
      setFormError("Please specify at least one eligible branch.");
      return;
    }
    if (Number.isNaN(minCgpa) || minCgpa < 0 || minCgpa > 10) {
      setFormError("Minimum CGPA must be between 0 and 10.");
      return;
    }
    if (Number.isNaN(vacancies) || vacancies < 1) {
      setFormError("Vacancies must be at least 1.");
      return;
    }

    const payload = {
      companyName: form.companyName.trim(),
      jobTitle: form.jobTitle.trim(),
      jobDescription: form.jobDescription.trim(),
      jobLocation: form.jobLocation.trim(),
      requiredSkills: skills,
      eligibilityCriteria: form.eligibilityCriteria.trim(),
      eligibleBranches: branches,
      minCgpa,
      graduationYear: form.graduationYear.trim(),
      packageCtc: form.packageCtc.trim(),
      applicationDeadline: form.applicationDeadline,
      driveDate: form.driveDate,
      vacancies,
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingDrive) {
        await updatePlacementDrive(editingDrive.id, payload);
        toast.success("Placement drive updated successfully!");
      } else {
        await createPlacementDrive(payload);
        toast.success("Placement drive created successfully!");
      }
      setFormOpen(false);
      await loadDrives();
    } catch (err: any) {
      setFormError(err?.message || "Failed to save placement drive.");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseDrive = async (drive: PlacementDrive) => {
    try {
      await closePlacementDrive(drive.id);
      toast.success(`Drive for ${drive.companyName} has been closed.`);
      await loadDrives();
    } catch (err: any) {
      toast.error(err?.message || "Failed to close drive.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDrive) return;
    setDeleting(true);
    try {
      await deletePlacementDrive(deletingDrive.id);
      toast.success(`Deleted drive for ${deletingDrive.companyName}.`);
      setDeletingDrive(null);
      await loadDrives();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete drive.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Placement Drive Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Create, update, close, or remove campus recruitment drives.
          </p>
        </div>

        <Button onClick={openCreateModal} size="sm" className="w-fit">
          <Plus className="h-4 w-4 mr-1.5" />
          Create Placement Drive
        </Button>
      </div>

      {/* Search & Status Filters */}
      <Card className="p-4 border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by company, job role, location, or skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {st === "all" ? "All Drives" : st}
            </button>
          ))}
        </div>
      </Card>

      {/* Drives List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : drives.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <Briefcase className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Placement Drives Found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Create a new placement drive or adjust your search filters.
          </p>
          <Button onClick={openCreateModal} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />
            Create Drive
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {drives.map((drive) => (
            <Card
              key={drive.id}
              className="p-5 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {drive.companyName}
                  </h2>
                  <span className="text-slate-300">·</span>
                  <span className="text-sm font-semibold text-blue-700">{drive.jobTitle}</span>
                  <Badge
                    variant={
                      drive.status === "Active"
                        ? "success"
                        : drive.status === "Upcoming"
                        ? "info"
                        : "muted"
                    }
                  >
                    {drive.status}
                  </Badge>
                  <Badge variant="points">{drive.packageCtc}</Badge>
                </div>

                <p className="text-xs text-slate-600 line-clamp-1">{drive.jobDescription}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {drive.jobLocation}
                  </span>
                  <span>Min CGPA: {drive.minCgpa}</span>
                  <span>Batch: {drive.graduationYear}</span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {drive.applicationsCount ?? 0} Applicants ({drive.vacancies} Vacancies)
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Deadline: {formatDate(drive.applicationDeadline)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setViewingDrive(drive)}>
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  Details
                </Button>
                <Button variant="outline" size="sm" onClick={() => openEditModal(drive)}>
                  <Edit3 className="h-3.5 w-3.5 mr-1" />
                  Edit
                </Button>
                {drive.status !== "Closed" && (
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => handleCloseDrive(drive)}
                  >
                    <Lock className="h-3.5 w-3.5 mr-1" />
                    Close Drive
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                  onClick={() => setDeletingDrive(drive)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Drive Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {editingDrive ? "Edit Placement Drive" : "Create New Placement Drive"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Specify company details, role requirements, eligibility criteria, and drive schedule.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDrive} className="space-y-4 pt-2">
            {formError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Company Name *</label>
                <Input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. FinStack Technologies"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Job Title / Role *</label>
                <Input
                  value={form.jobTitle}
                  onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                  placeholder="e.g. Software Development Engineer"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Job Description *</label>
              <textarea
                rows={3}
                value={form.jobDescription}
                onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
                placeholder="Role responsibilities, tech stack, and selection rounds..."
                className="w-full rounded-lg border border-input bg-white p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Location *</label>
                <Input
                  value={form.jobLocation}
                  onChange={(e) => setForm({ ...form, jobLocation: e.target.value })}
                  placeholder="Bengaluru / Remote"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Package / CTC *</label>
                <Input
                  value={form.packageCtc}
                  onChange={(e) => setForm({ ...form, packageCtc: e.target.value })}
                  placeholder="e.g. 14 LPA"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Vacancies *</label>
                <Input
                  type="number"
                  min={1}
                  value={form.vacancies}
                  onChange={(e) => setForm({ ...form, vacancies: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Min CGPA *</label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={form.minCgpa}
                  onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Graduation Year *</label>
                <Input
                  value={form.graduationYear}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                  placeholder="2026"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Drive Status *</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as DriveStatus })}
                  className="w-full h-10 rounded-lg border border-input bg-white px-3 text-sm font-medium text-slate-800"
                >
                  <option value="Active">Active</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Eligible Branches (comma separated) *
                </label>
                <Input
                  value={form.eligibleBranches}
                  onChange={(e) => setForm({ ...form, eligibleBranches: e.target.value })}
                  placeholder="CSE, IT, ECE"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Required Skills (comma separated)
                </label>
                <Input
                  value={form.requiredSkills}
                  onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
                  placeholder="React, Node.js, SQL"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Eligibility Criteria *</label>
              <Input
                value={form.eligibilityCriteria}
                onChange={(e) => setForm({ ...form, eligibilityCriteria: e.target.value })}
                placeholder="No active backlogs, B.Tech final year students..."
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Application Deadline *</label>
                <Input
                  type="date"
                  value={form.applicationDeadline}
                  onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Drive Date *</label>
                <Input
                  type="date"
                  value={form.driveDate}
                  onChange={(e) => setForm({ ...form, driveDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : editingDrive ? (
                  "Save Changes"
                ) : (
                  "Create Drive"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Details Modal */}
      <Dialog open={!!viewingDrive} onOpenChange={(o) => !o && setViewingDrive(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {viewingDrive && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="text-lg font-bold text-slate-900">
                    {viewingDrive.companyName}
                  </DialogTitle>
                  <Badge
                    variant={
                      viewingDrive.status === "Active"
                        ? "success"
                        : viewingDrive.status === "Upcoming"
                        ? "info"
                        : "muted"
                    }
                  >
                    {viewingDrive.status}
                  </Badge>
                </div>
                <DialogDescription className="text-xs font-semibold text-blue-700">
                  {viewingDrive.jobTitle} · {viewingDrive.packageCtc} · {viewingDrive.jobLocation}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2 text-xs text-slate-700">
                <div>
                  <p className="font-bold text-slate-900 mb-1">Job Description</p>
                  <p className="leading-relaxed text-slate-600">{viewingDrive.jobDescription}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <div>
                    <span className="text-slate-500">Min CGPA:</span>{" "}
                    <strong>{viewingDrive.minCgpa}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Graduation Year:</span>{" "}
                    <strong>{viewingDrive.graduationYear}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Vacancies:</span>{" "}
                    <strong>{viewingDrive.vacancies}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Applications:</span>{" "}
                    <strong>{viewingDrive.applicationsCount ?? 0}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Deadline:</span>{" "}
                    <strong>{formatDate(viewingDrive.applicationDeadline)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Drive Date:</span>{" "}
                    <strong>{formatDate(viewingDrive.driveDate)}</strong>
                  </div>
                </div>
                <div>
                  <p className="font-bold text-slate-900 mb-1">Eligibility Criteria</p>
                  <p className="text-slate-600">{viewingDrive.eligibilityCriteria}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 mb-1">Eligible Branches</p>
                  <div className="flex flex-wrap gap-1.5">
                    {viewingDrive.eligibleBranches.map((b) => (
                      <Badge key={b} variant="outline">
                        {b}
                      </Badge>
                    ))}
                  </div>
                </div>
                {viewingDrive.requiredSkills.length > 0 && (
                  <div>
                    <p className="font-bold text-slate-900 mb-1">Required Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {viewingDrive.requiredSkills.map((sk) => (
                        <Badge key={sk} variant="muted">
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="pt-2">
                <Button asChild size="sm">
                  <Link href={`/placement/applications?driveId=${viewingDrive.id}`}>
                    View Drive Applications
                  </Link>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deletingDrive} onOpenChange={(o) => !o && setDeletingDrive(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Delete Placement Drive
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 pt-1">
              Are you sure you want to permanently delete{" "}
              <strong>
                {deletingDrive?.companyName} ({deletingDrive?.jobTitle})
              </strong>
              ? All linked student applications for this drive will also be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button variant="outline" onClick={() => setDeletingDrive(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Drive"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
