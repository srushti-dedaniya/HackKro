"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Loader2,
  AlertCircle,
  Plus,
  Users,
  Crown,
  MessageSquareText,
  CalendarClock,
  Star,
  Send,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { getAssignedTeamDetail, updateTeamProgress } from "@/lib/mentor/api";
import {
  AssignedTeamDetail,
  MilestoneItem,
  TeamHealthStatus,
} from "@/types/mentor";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

function getTeamStatusVariant(status: TeamHealthStatus) {
  if (status === "Completed" || status === "On Track") return "success";
  if (status === "Needs Attention") return "warning";
  return "destructive";
}

export default function MentorTeamDetailPage() {
  const params = useParams();
  const teamId = String(params?.id || "");

  const [detail, setDetail] = React.useState<AssignedTeamDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [newMilestoneTitle, setNewMilestoneTitle] = React.useState("");
  const [newMilestoneDesc, setNewMilestoneDesc] = React.useState("");
  const [newUpdateNote, setNewUpdateNote] = React.useState("");

  const loadDetail = React.useCallback(async () => {
    if (!teamId) return;
    setError("");
    try {
      const data = await getAssignedTeamDetail(teamId);
      setDetail(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load team details.");
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  React.useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleMilestoneStatusToggle = async (
    milestone: MilestoneItem,
    nextStatus: "pending" | "in_progress" | "completed"
  ) => {
    if (!detail) return;
    setSaving(true);
    try {
      const updatedMilestones = detail.milestones.map((m) =>
        m.id === milestone.id ? { ...m, status: nextStatus } : m
      );
      const res = await updateTeamProgress(detail.id, {
        milestones: updatedMilestones,
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              milestones: res.milestones,
              progressPercent: res.progressPercent,
              status: res.status,
            }
          : prev
      );
      toast.success("Milestone status updated");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update milestone.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: TeamHealthStatus) => {
    if (!detail) return;
    setSaving(true);
    try {
      const res = await updateTeamProgress(detail.id, { status: newStatus });
      setDetail((prev) => (prev ? { ...prev, status: res.status } : prev));
      toast.success(`Team status updated to ${newStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update team status.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !newMilestoneTitle.trim()) return;
    setSaving(true);
    try {
      const newM: MilestoneItem = {
        id: `m-${Date.now()}`,
        title: newMilestoneTitle.trim(),
        description: newMilestoneDesc.trim(),
        status: "pending",
      };
      const updatedMilestones = [...detail.milestones, newM];
      const res = await updateTeamProgress(detail.id, {
        milestones: updatedMilestones,
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              milestones: res.milestones,
              progressPercent: res.progressPercent,
            }
          : prev
      );
      setNewMilestoneTitle("");
      setNewMilestoneDesc("");
      toast.success("Milestone added to team roadmap");
    } catch (err: any) {
      toast.error(err?.message || "Failed to add milestone.");
    } finally {
      setSaving(false);
    }
  };

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !newUpdateNote.trim()) return;
    setSaving(true);
    try {
      const res = await updateTeamProgress(detail.id, {
        newUpdateMessage: newUpdateNote.trim(),
      });
      setDetail((prev) => (prev ? { ...prev, updates: res.updates } : prev));
      setNewUpdateNote("");
      toast.success("Progress note posted");
    } catch (err: any) {
      toast.error(err?.message || "Failed to post update note.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="p-8 text-center border-red-200 bg-red-50/40 space-y-3">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Access Restricted or Not Found</h2>
          <p className="text-sm text-slate-600">{error}</p>
          <Button asChild variant="outline" size="sm">
            <Link href="/mentor/teams">Back to Assigned Teams</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const completedCount = detail.milestones.filter((m) => m.status === "completed").length;
  const pendingCount = detail.milestones.filter((m) => m.status !== "completed").length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="text-slate-600 -ml-2">
          <Link href="/mentor/teams" className="flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Assigned Teams
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/mentor/doubts?teamId=${detail.id}`}>
              <MessageSquareText className="h-3.5 w-3.5 mr-1.5" />
              Doubt Chat ({detail.unreadDoubtsCount} unread)
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/mentor/feedback">Give Feedback</Link>
          </Button>
        </div>
      </div>

      {/* Team & Project Overview Header */}
      <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {detail.teamName}
              </h1>
              <Badge variant={getTeamStatusVariant(detail.status)}>{detail.status}</Badge>
              <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                {detail.teamCode}
              </span>
            </div>
            <p className="text-sm font-bold text-blue-700">{detail.projectTitle}</p>
            <p className="text-xs text-slate-600 max-w-3xl">
              {detail.projectDescription}
            </p>
            <p className="text-xs font-medium text-slate-500">
              Event: {detail.eventName} · Mode: {detail.eventMode}
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Overall Progress</span>
              <span className="text-base font-extrabold text-blue-600">
                {detail.progressPercent}%
              </span>
            </div>
            <Progress value={detail.progressPercent} className="h-2.5" />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{completedCount} completed</span>
              <span>{pendingCount} pending</span>
            </div>
            <div className="pt-1">
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                Team Health Status
              </label>
              <select
                value={detail.status}
                disabled={saving}
                onChange={(e) => handleStatusChange(e.target.value as TeamHealthStatus)}
                aria-label="Update team health status"
                className="w-full h-8 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="On Track">On Track</option>
                <option value="Needs Attention">Needs Attention</option>
                <option value="At Risk">At Risk</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Milestones + Submissions + Updates */}
        <div className="lg:col-span-7 space-y-6">
          {/* Milestones Tracking */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Project Milestones ({completedCount}/{detail.milestones.length})
            </h2>

            {detail.milestones.length === 0 ? (
              <p className="text-xs text-slate-500">No milestones created yet.</p>
            ) : (
              <div className="space-y-3">
                {detail.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {m.status === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : m.status === "in_progress" ? (
                        <Clock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-300 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-bold text-slate-900">{m.title}</p>
                        {m.description && (
                          <p className="text-xs text-slate-600">{m.description}</p>
                        )}
                        {m.dueDate && (
                          <p className="text-[11px] text-slate-400">
                            Target: {formatDate(m.dueDate)}
                          </p>
                        )}
                      </div>
                    </div>

                    <select
                      value={m.status}
                      disabled={saving}
                      onChange={(e) =>
                        handleMilestoneStatusToggle(
                          m,
                          e.target.value as "pending" | "in_progress" | "completed"
                        )
                      }
                      aria-label={`Status for ${m.title}`}
                      className="h-8 rounded-lg border border-input bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 shrink-0"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                ))}
              </div>
            )}

            {/* Add New Milestone */}
            <form
              onSubmit={handleAddMilestone}
              className="pt-3 border-t border-slate-100 space-y-2.5"
            >
              <p className="text-xs font-bold text-slate-700">Add Milestone</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  placeholder="Milestone title (e.g., API Load Test)"
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
                <Input
                  placeholder="Short description (optional)"
                  value={newMilestoneDesc}
                  onChange={(e) => setNewMilestoneDesc(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <Button type="submit" size="sm" disabled={saving || !newMilestoneTitle.trim()}>
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Add Milestone
              </Button>
            </form>
          </Card>

          {/* Submissions */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Team Submissions ({detail.submissions.length})
            </h2>
            {detail.submissions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No project deliverables submitted by this team yet.
              </p>
            ) : (
              <div className="space-y-3">
                {detail.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {sub.round}
                        </span>
                        <Badge variant="info" className="text-[10px]">
                          {sub.status}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-slate-700 break-all">
                        {sub.value}
                      </p>
                      {sub.notes && (
                        <p className="text-xs text-slate-500">{sub.notes}</p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Submitted {formatDate(sub.submittedAt)}
                      </p>
                    </div>
                    {/^https?:\/\//i.test(sub.value) && (
                      <Button asChild variant="outline" size="sm" className="shrink-0">
                        <a href={sub.value} target="_blank" rel="noopener noreferrer">
                          Open
                          <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Team & Mentor Updates */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Team Updates &amp; Checkpoints
            </h2>

            <form onSubmit={handlePostUpdate} className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="Post a mentor checkpoint note or action item..."
                value={newUpdateNote}
                onChange={(e) => setNewUpdateNote(e.target.value)}
                className="h-9 text-xs flex-1"
              />
              <Button type="submit" size="sm" disabled={saving || !newUpdateNote.trim()}>
                <Send className="h-3.5 w-3.5 mr-1.5" />
                Post Update
              </Button>
            </form>

            {detail.updates.length === 0 ? (
              <p className="text-xs text-slate-500">No updates logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.updates.map((upd) => (
                  <div
                    key={upd.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-slate-800">
                        {upd.authorName}{" "}
                        <Badge
                          variant={upd.authorRole === "mentor" ? "warning" : "muted"}
                          className="text-[10px] ml-1"
                        >
                          {upd.authorRole === "mentor" ? "Mentor" : "Team"}
                        </Badge>
                      </span>
                      <span className="text-slate-400">
                        {formatDate(upd.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{upd.message}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right 5 Cols: Members + Sessions + Feedback History */}
        <div className="lg:col-span-5 space-y-6">
          {/* Team Members */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Team Members ({detail.members.length})
              </h2>
            </div>
            <div className="space-y-2">
              {detail.members.map((m, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1">
                      {m.name}
                      {m.role === "leader" && (
                        <Crown className="h-3 w-3 text-amber-500" />
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{m.email}</p>
                  </div>
                  <Badge variant={m.role === "leader" ? "info" : "muted"} className="text-[10px]">
                    {m.role === "leader" ? "Leader" : "Member"}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* Team Sessions */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Team Sessions ({detail.sessions.length})
                </h2>
              </div>
              <Link
                href="/mentor/sessions"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Schedule
              </Link>
            </div>
            {detail.sessions.length === 0 ? (
              <p className="text-xs text-slate-500">No sessions scheduled with this team.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-200/70 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{s.title}</span>
                      <Badge
                        variant={
                          s.status === "completed"
                            ? "success"
                            : s.status === "cancelled"
                            ? "destructive"
                            : "info"
                        }
                        className="text-[10px]"
                      >
                        {s.status}
                      </Badge>
                    </div>
                    <p className="text-slate-500">
                      {new Date(s.scheduledAt).toLocaleString()} · {s.durationMinutes} min
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Feedback History */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />
                <h2 className="text-base font-bold text-slate-900">
                  Feedback History ({detail.feedbackHistory.length})
                </h2>
              </div>
              <Link
                href="/mentor/feedback"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Add Feedback
              </Link>
            </div>
            {detail.feedbackHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No feedback submitted for this team yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.feedbackHistory.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px]">
                        {f.category}
                      </Badge>
                      <span className="font-bold text-amber-600">{f.rating}/5 ★</span>
                    </div>
                    <p className="text-slate-700">{f.comments}</p>
                    {f.improvements && (
                      <p className="text-[11px] text-slate-500">
                        <strong>Improvements:</strong> {f.improvements}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {formatDate(f.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
