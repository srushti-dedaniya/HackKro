"use client";

import * as React from "react";
import {
  Calendar as CalendarIcon,
  List,
  Plus,
  ExternalLink,
  Edit3,
  XCircle,
  CheckCircle2,
  Clock,
  Users,
  Bell,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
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
  listMentorSessions,
  createMentorSession,
  updateMentorSession,
  cancelMentorSession,
} from "@/lib/mentor/api";
import { MentorSessionItem, MentoringSessionType } from "@/types/mentor";
import { toast } from "sonner";

function toLocalDatetimeInput(iso?: string) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 24 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function MentorSessionsPage() {
  const [sessions, setSessions] = React.useState<MentorSessionItem[]>([]);
  const [teamOptions, setTeamOptions] = React.useState<
    { id: string; name: string; projectTitle: string }[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [viewMode, setViewMode] = React.useState<"list" | "calendar">("list");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");

  // Calendar Month State
  const [calMonth, setCalMonth] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingSession, setEditingSession] = React.useState<MentorSessionItem | null>(
    null
  );
  const [sessionType, setSessionType] =
    React.useState<MentoringSessionType>("one_to_one");
  const [selectedTeamIds, setSelectedTeamIds] = React.useState<string[]>([]);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [scheduledAt, setScheduledAt] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState("45");
  const [meetingLink, setMeetingLink] = React.useState("");
  const [sendReminder, setSendReminder] = React.useState(true);
  const [formError, setFormError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Cancel Dialog
  const [cancellingSession, setCancellingSession] =
    React.useState<MentorSessionItem | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelling, setCancelling] = React.useState(false);

  const loadSessions = React.useCallback(async () => {
    setError("");
    try {
      const data = await listMentorSessions({
        status: statusFilter,
        type: typeFilter,
      });
      setSessions(data.sessions);
      setTeamOptions(data.assignedTeamOptions);
    } catch (err: any) {
      setError(err?.message || "Failed to load mentoring sessions.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter]);

  React.useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const openCreateModal = () => {
    setEditingSession(null);
    setSessionType("one_to_one");
    setSelectedTeamIds(teamOptions[0] ? [teamOptions[0].id] : []);
    setTitle("");
    setDescription("");
    setScheduledAt(toLocalDatetimeInput());
    setDurationMinutes("45");
    setMeetingLink("https://meet.google.com/hk-mentor-session");
    setSendReminder(true);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (sess: MentorSessionItem) => {
    setEditingSession(sess);
    setSessionType(sess.sessionType);
    setSelectedTeamIds(sess.teams.map((t) => t.id));
    setTitle(sess.title);
    setDescription(sess.description || "");
    setScheduledAt(toLocalDatetimeInput(sess.scheduledAt));
    setDurationMinutes(String(sess.durationMinutes));
    setMeetingLink(sess.meetingLink);
    setSendReminder(Boolean(sess.reminderSent));
    setFormError("");
    setModalOpen(true);
  };

  const toggleTeamSelection = (id: string) => {
    if (sessionType === "one_to_one") {
      setSelectedTeamIds([id]);
    } else {
      setSelectedTeamIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!title.trim() || selectedTeamIds.length === 0 || !meetingLink.trim()) {
      setFormError("Please fill in title, team(s), date/time, and a valid meeting link.");
      return;
    }

    setSaving(true);
    try {
      const isoDate = new Date(scheduledAt).toISOString();
      if (editingSession) {
        await updateMentorSession(editingSession.id, {
          sessionType,
          teamIds: selectedTeamIds,
          title: title.trim(),
          description: description.trim(),
          scheduledAt: isoDate,
          durationMinutes: Number(durationMinutes) || 45,
          meetingLink: meetingLink.trim(),
        });
        toast.success("Mentoring session updated!");
      } else {
        await createMentorSession({
          sessionType,
          teamIds: selectedTeamIds,
          title: title.trim(),
          description: description.trim(),
          scheduledAt: isoDate,
          durationMinutes: Number(durationMinutes) || 45,
          meetingLink: meetingLink.trim(),
          sendReminder,
        });
        toast.success(
          sendReminder
            ? "Session scheduled & reminder sent to team members!"
            : "Mentoring session scheduled!"
        );
      }
      setModalOpen(false);
      await loadSessions();
    } catch (err: any) {
      setFormError(err?.message || "Unable to save session.");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkCompleted = async (sess: MentorSessionItem) => {
    try {
      await updateMentorSession(sess.id, { status: "completed" });
      toast.success("Session marked as completed!");
      await loadSessions();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update session status.");
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingSession) return;
    setCancelling(true);
    try {
      await cancelMentorSession(
        cancellingSession.id,
        cancelReason.trim() || "Cancelled by mentor"
      );
      toast.success("Session cancelled and team notified.");
      setCancellingSession(null);
      setCancelReason("");
      await loadSessions();
    } catch (err: any) {
      toast.error(err?.message || "Failed to cancel session.");
    } finally {
      setCancelling(false);
    }
  };

  // Calendar Helpers
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = Array.from(
    { length: firstDayOffset + daysInMonth },
    (_, i) => (i < firstDayOffset ? null : i - firstDayOffset + 1)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Session Scheduling
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Schedule 1:1 or group mentoring sessions, manage calendar slots, and send reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                viewMode === "list"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                viewMode === "calendar"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          <Button onClick={openCreateModal} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />
            Schedule Session
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {["all", "upcoming", "completed", "cancelled"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {st === "all" ? "All Sessions" : st}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by session type"
          className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Formats (1:1 &amp; Group)</option>
          <option value="one_to_one">1:1 Sessions Only</option>
          <option value="group">Group Sessions Only</option>
        </select>
      </Card>

      {/* Main Content */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : viewMode === "calendar" ? (
        <Card className="p-4 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {calMonth.toLocaleString("en-US", { month: "long", year: "numeric" })}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-500 pb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="min-h-[84px] rounded-lg bg-slate-50/40" />;
                  }
                  const daySessions = sessions.filter((s) => {
                    const sd = new Date(s.scheduledAt);
                    return (
                      sd.getFullYear() === year &&
                      sd.getMonth() === month &&
                      sd.getDate() === day
                    );
                  });

                  return (
                    <div
                      key={day}
                      className="min-h-[84px] rounded-lg border border-slate-200/80 bg-white p-1.5 space-y-1"
                    >
                      <span className="text-xs font-bold text-slate-700">{day}</span>
                      {daySessions.map((ds) => (
                        <button
                          key={ds.id}
                          type="button"
                          onClick={() => openEditModal(ds)}
                          className={`w-full text-left rounded px-1.5 py-0.5 text-[10px] font-semibold truncate block ${
                            ds.status === "completed"
                              ? "bg-emerald-50 text-emerald-700"
                              : ds.status === "cancelled"
                              ? "bg-red-50 text-red-600 line-through"
                              : "bg-blue-50 text-blue-700"
                          }`}
                          title={ds.title}
                        >
                          {new Date(ds.scheduledAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          {ds.title}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      ) : sessions.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <CalendarIcon className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Mentoring Sessions Found</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Schedule a 1:1 or group mentoring check-in for your assigned teams.
          </p>
          <Button onClick={openCreateModal} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />
            Schedule Session
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions.map((sess) => (
            <Card
              key={sess.id}
              className="p-4 sm:p-5 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {sess.title}
                  </h2>
                  <Badge
                    variant={
                      sess.status === "completed"
                        ? "success"
                        : sess.status === "cancelled"
                        ? "destructive"
                        : "info"
                    }
                  >
                    {sess.status}
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {sess.sessionType === "group" ? "Group Session" : "1:1 Session"}
                  </Badge>
                  {sess.reminderSent && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Bell className="h-3 w-3 text-blue-500" /> Reminder sent
                    </span>
                  )}
                </div>

                {sess.description && (
                  <p className="text-xs text-slate-600">{sess.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                  <span className="flex items-center gap-1 font-medium text-slate-700">
                    <Users className="h-3.5 w-3.5 text-blue-500" />
                    {sess.teams.map((t) => t.name).join(", ")}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(sess.scheduledAt).toLocaleString()} ({sess.durationMinutes} min)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {sess.status !== "cancelled" && (
                  <Button asChild variant="outline" size="sm">
                    <a href={sess.meetingLink} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      Join
                    </a>
                  </Button>
                )}

                {sess.status === "upcoming" && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(sess)}
                    >
                      <Edit3 className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => handleMarkCompleted(sess)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Complete
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:bg-red-50 border-red-200"
                      onClick={() => setCancellingSession(sess)}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Session Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingSession ? "Edit Mentoring Session" : "Schedule Mentoring Session"}
            </DialogTitle>
            <DialogDescription>
              Create a 1:1 or group session for your assigned teams with a meeting link.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveSession} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Session Format</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSessionType("one_to_one");
                    setSelectedTeamIds((prev) => (prev[0] ? [prev[0]] : []));
                  }}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                    sessionType === "one_to_one"
                      ? "bg-blue-50 border-blue-500 text-blue-700"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  1:1 Mentoring Session
                </button>
                <button
                  type="button"
                  onClick={() => setSessionType("group")}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                    sessionType === "group"
                      ? "bg-blue-50 border-blue-500 text-blue-700"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  Group Session
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Select Assigned Team{sessionType === "group" ? "s" : ""}
              </label>
              <div className="space-y-1.5 max-h-32 overflow-y-auto rounded-lg border border-slate-200 p-2 bg-slate-50/50">
                {teamOptions.map((t) => {
                  const checked = selectedTeamIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer p-1 rounded hover:bg-white"
                    >
                      <input
                        type={sessionType === "one_to_one" ? "radio" : "checkbox"}
                        checked={checked}
                        onChange={() => toggleTeamSelection(t.id)}
                      />
                      <span>
                        <strong>{t.name}</strong> — {t.projectTitle}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Session Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Architecture & API Performance Review"
                required
                className="h-9 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Date &amp; Time</label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  required
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Duration (mins)</label>
                <Input
                  type="number"
                  min={15}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  required
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Meeting Link</label>
              <Input
                type="url"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.google.com/..."
                required
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Agenda / Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Topics to cover during this mentoring check-in..."
                className="w-full rounded-lg border border-input bg-white p-2.5 text-xs text-slate-800"
              />
            </div>

            {!editingSession && (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendReminder}
                  onChange={(e) => setSendReminder(e.target.checked)}
                />
                <span>Send calendar reminder notification to team members</span>
              </label>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                {editingSession ? "Save Changes" : "Create Session"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={!!cancellingSession}
        onOpenChange={(open) => !open && setCancellingSession(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Mentoring Session</DialogTitle>
            <DialogDescription>
              Cancel &ldquo;{cancellingSession?.title}&rdquo;? Assigned team members will
              receive a cancellation notification.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Reason for cancellation (optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="h-9 text-xs"
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancellingSession(null)}
            >
              Keep Session
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmCancel}
              disabled={cancelling}
            >
              {cancelling && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Confirm Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
