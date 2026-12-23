"use client";

import * as React from "react";
import {
  Mail,
  Send,
  Clock,
  AlertTriangle,
  SkipForward,
  CheckCircle2,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  CalendarClock,
  ClipboardCheck,
  Users,
  ShieldAlert,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DetailDrawer } from "@/components/common/DetailDrawer";
import {
  adminAssignMentor,
  adminAssignSession,
  adminAssignTask,
  createAdminAnnouncement,
  getAdminDispatchOptions,
  getAdminNotificationSummary,
  listAdminAnnouncements,
  listAdminEmailLogs,
} from "@/lib/admin-notifications/api";
import {
  AdminAnnouncementItem,
  AdminDispatchOptions,
  EmailDeliveryStatus,
  EmailNotificationLogItem,
  EmailNotificationSummary,
} from "@/types/admin-notifications";
import { PaginationMeta } from "@/types/week5";
import { toast } from "sonner";

function getStatusVariant(status: EmailDeliveryStatus) {
  if (status === "Sent") return "success";
  if (status === "Pending") return "info";
  if (status === "Failed") return "destructive";
  return "warning";
}

export default function AdminNotificationsPage() {
  const [activeTab, setActiveTab] = React.useState<
    "logs" | "announcements" | "dispatch"
  >("logs");

  const [summary, setSummary] = React.useState<EmailNotificationSummary | null>(
    null
  );
  const [logs, setLogs] = React.useState<EmailNotificationLogItem[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = React.useState("all");
  const [eventFilter, setEventFilter] = React.useState("all");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [announcements, setAnnouncements] = React.useState<AdminAnnouncementItem[]>(
    []
  );
  const [options, setOptions] = React.useState<AdminDispatchOptions>({
    mentors: [],
    teams: [],
    participants: [],
  });

  const [selectedLog, setSelectedLog] =
    React.useState<EmailNotificationLogItem | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  // Announcement composer state
  const [annTitle, setAnnTitle] = React.useState("");
  const [annMessage, setAnnMessage] = React.useState("");
  const [annAudience, setAnnAudience] = React.useState<
    "all" | "participant" | "mentor" | "judge" | "placement_officer"
  >("all");
  const [annPriority, setAnnPriority] = React.useState<
    "normal" | "important" | "urgent"
  >("important");
  const [annActionUrl, setAnnActionUrl] = React.useState("");
  const [submittingAnn, setSubmittingAnn] = React.useState(false);

  // Quick dispatch states (Admin -> Mentor/Session/Assignment)
  const [dispatchMode, setDispatchMode] = React.useState<
    "task" | "session" | "mentor"
  >("task");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");
  const [taskInstructions, setTaskInstructions] = React.useState("");
  const [taskResourceUrl, setTaskResourceUrl] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskTeamId, setTaskTeamId] = React.useState("");

  const [sessMentorId, setSessMentorId] = React.useState("");
  const [sessTeamId, setSessTeamId] = React.useState("");
  const [sessTitle, setSessTitle] = React.useState("");
  const [sessDesc, setSessDesc] = React.useState("");
  const [sessDate, setSessDate] = React.useState("");
  const [sessLink, setSessLink] = React.useState("https://meet.google.com/hackkro-demo");

  const [assignMentorId, setAssignMentorId] = React.useState("");
  const [assignTeamId, setAssignTeamId] = React.useState("");
  const [assignProjectTitle, setAssignProjectTitle] = React.useState("");
  const [dispatching, setDispatching] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadAll = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [sumRes, logsRes, annRes, optRes] = await Promise.all([
        getAdminNotificationSummary(),
        listAdminEmailLogs({
          status: statusFilter,
          eventType: eventFilter,
          recipientRole: roleFilter,
          search: debouncedSearch,
          page,
          limit: 15,
        }),
        listAdminAnnouncements(),
        getAdminDispatchOptions(),
      ]);
      setSummary(sumRes);
      setLogs(logsRes.items);
      setPagination(logsRes.pagination);
      setAnnouncements(annRes);
      setOptions(optRes);

      if (!taskTeamId && optRes.teams.length > 0) setTaskTeamId(optRes.teams[0].id);
      if (!sessMentorId && optRes.mentors.length > 0)
        setSessMentorId(optRes.mentors[0].id);
      if (!sessTeamId && optRes.teams.length > 0) setSessTeamId(optRes.teams[0].id);
      if (!assignMentorId && optRes.mentors.length > 0)
        setAssignMentorId(optRes.mentors[0].id);
      if (!assignTeamId && optRes.teams.length > 0) setAssignTeamId(optRes.teams[0].id);
    } catch (err: any) {
      setError(err?.message || "Failed to load email notification center.");
    } finally {
      setLoading(false);
    }
  }, [
    statusFilter,
    eventFilter,
    roleFilter,
    debouncedSearch,
    page,
    taskTeamId,
    sessMentorId,
    sessTeamId,
    assignMentorId,
    assignTeamId,
  ]);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) {
      toast.error("Title and announcement message are required.");
      return;
    }
    setSubmittingAnn(true);
    try {
      await createAdminAnnouncement({
        title: annTitle.trim(),
        message: annMessage.trim(),
        targetAudience: annAudience,
        priority: annPriority,
        actionUrl: annActionUrl.trim() || undefined,
      });
      toast.success("Announcement published and queued for email delivery.");
      setAnnTitle("");
      setAnnMessage("");
      setAnnActionUrl("");
      setTimeout(() => loadAll(), 400);
    } catch (err: any) {
      toast.error(err?.message || "Failed to publish announcement.");
    } finally {
      setSubmittingAnn(false);
    }
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatching(true);
    try {
      if (dispatchMode === "task") {
        if (!taskTitle.trim() || !taskDueDate || !taskTeamId) {
          toast.error("Assignment title, team, and deadline are required.");
          setDispatching(false);
          return;
        }
        await adminAssignTask({
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          instructions: taskInstructions.trim(),
          resourceUrl: taskResourceUrl.trim(),
          dueDate: new Date(taskDueDate).toISOString(),
          teamId: taskTeamId,
        });
        toast.success("Assignment created and email notifications queued.");
        setTaskTitle("");
        setTaskDesc("");
        setTaskInstructions("");
        setTaskResourceUrl("");
      } else if (dispatchMode === "session") {
        if (!sessTitle.trim() || !sessDate || !sessMentorId || !sessTeamId) {
          toast.error("Mentor, team, session title, and schedule are required.");
          setDispatching(false);
          return;
        }
        await adminAssignSession({
          mentorId: sessMentorId,
          sessionType: "one_to_one",
          teamIds: [sessTeamId],
          title: sessTitle.trim(),
          description: sessDesc.trim(),
          scheduledAt: new Date(sessDate).toISOString(),
          durationMinutes: 45,
          meetingLink: sessLink.trim(),
        });
        toast.success("Session assigned and email notifications queued.");
        setSessTitle("");
        setSessDesc("");
      } else {
        if (!assignMentorId || !assignTeamId) {
          toast.error("Select both mentor and team.");
          setDispatching(false);
          return;
        }
        await adminAssignMentor({
          mentorId: assignMentorId,
          teamId: assignTeamId,
          projectTitle: assignProjectTitle.trim() || undefined,
        });
        toast.success("Mentor assigned to team and notifications queued.");
        setAssignProjectTitle("");
      }
      setTimeout(() => loadAll(), 450);
    } catch (err: any) {
      toast.error(err?.message || "Action failed.");
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Email Notifications &amp; Announcements
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Monitor Resend transactional delivery logs, publish announcements, and dispatch
            assignments or mentoring sessions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAll} className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Resend Configuration Status Banner (No Secrets Shown) */}
      {summary && (
        <Card
          className={`p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            summary.emailConfig.configured
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-amber-200 bg-amber-50/50"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                summary.emailConfig.configured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {summary.emailConfig.configured ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-900">
                  Resend Email Provider Status:
                </p>
                <Badge
                  variant={summary.emailConfig.configured ? "success" : "warning"}
                >
                  {summary.emailConfig.configured
                    ? "API Key Configured"
                    : "Not Configured (Local Safe Mode)"}
                </Badge>
                <Badge variant={summary.emailConfig.enabled ? "info" : "muted"}>
                  {summary.emailConfig.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Sender: <span className="font-mono font-semibold">{summary.emailConfig.from}</span>
                {!summary.emailConfig.configured &&
                  " — RESEND_API_KEY is currently blank. Events are logged cleanly as Skipped without blocking platform actions."}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Emails Sent</p>
            <Mail className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {summary?.counts.sent ?? 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Delivered via Resend API</p>
        </Card>

        <Card className="p-4 border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Pending Queue</p>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {summary?.counts.pending ?? 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Awaiting worker dispatch</p>
        </Card>

        <Card className="p-4 border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Failed</p>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {summary?.counts.failed ?? 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Provider/network errors</p>
        </Card>

        <Card className="p-4 border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Skipped</p>
            <SkipForward className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            {summary?.counts.skipped ?? 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Missing config or opt-out
          </p>
        </Card>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl p-1.5 shadow-2xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("logs")}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === "logs"
              ? "bg-blue-50 text-blue-700 font-bold"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Email Delivery Logs ({summary?.counts.total ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("announcements")}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === "announcements"
              ? "bg-blue-50 text-blue-700 font-bold"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          Announcements ({announcements.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("dispatch")}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
            activeTab === "dispatch"
              ? "bg-blue-50 text-blue-700 font-bold"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Assign Task / Session / Mentor
        </button>
      </div>

      {/* TAB 1: EMAIL LOGS */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <Card className="p-4 border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search recipient, email, subject..."
                className="pl-9 h-9 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by delivery status"
              className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Sent">Sent</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Skipped">Skipped</option>
            </select>

            <select
              value={eventFilter}
              onChange={(e) => {
                setEventFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by event type"
              className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="all">All Event Types</option>
              <option value="SESSION_ASSIGNED">Session Assigned</option>
              <option value="SESSION_RESCHEDULED">Session Rescheduled</option>
              <option value="SESSION_CANCELLED">Session Cancelled</option>
              <option value="SESSION_UPDATED">Session Updated</option>
              <option value="SESSION_REMINDER">Session Reminder</option>
              <option value="ASSIGNMENT_CREATED">Assignment Created</option>
              <option value="ASSIGNMENT_UPDATED">Assignment Updated</option>
              <option value="ASSIGNMENT_DEADLINE_CHANGED">Deadline Changed</option>
              <option value="ASSIGNMENT_CANCELLED">Assignment Cancelled</option>
              <option value="ASSIGNMENT_REASSIGNED">Assignment Reassigned</option>
              <option value="MENTOR_ASSIGNED">New Mentor Assigned</option>
              <option value="TEAM_MEMBER_JOINED">Team Membership Change</option>
              <option value="ANNOUNCEMENT_SENT">Announcement Sent</option>
              <option value="FEEDBACK_RECEIVED">Feedback Received</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by recipient role"
              className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="all">All Recipient Roles</option>
              <option value="participant">Participants</option>
              <option value="mentor">Mentors</option>
              <option value="judge">Judges</option>
              <option value="placement_officer">Placement Officers</option>
            </select>
          </Card>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <Card className="p-6 text-center border-red-200 bg-red-50/40">
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">{error}</p>
            </Card>
          ) : logs.length === 0 ? (
            <Card className="p-10 text-center border-slate-200/90">
              <Mail className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <h2 className="text-base font-bold text-slate-900">
                No Email Notification Logs Found
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Schedule a session, assign a task, or publish an announcement to inspect
                email logs.
              </p>
            </Card>
          ) : (
            <Card className="border-slate-200/90 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Timestamp</th>
                      <th className="py-3 px-4 font-semibold">Recipient</th>
                      <th className="py-3 px-4 font-semibold">Event Type</th>
                      <th className="py-3 px-4 font-semibold">Subject</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => {
                          setSelectedLog(log);
                          setDrawerOpen(true);
                        }}
                        className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{log.recipientName}</p>
                          <p className="text-[11px] text-slate-500">
                            {log.recipientEmail} &bull;{" "}
                            <span className="capitalize">{log.recipientRole}</span>
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="muted">{log.eventType}</Badge>
                        </td>
                        <td className="py-3 px-4 max-w-[280px] truncate font-medium text-slate-800">
                          {log.subject}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={getStatusVariant(log.status)}>
                            {log.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/60 text-xs">
                  <span className="text-slate-500">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
                    logs)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: ANNOUNCEMENTS */}
      {activeTab === "announcements" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-5 border-slate-200/90 space-y-4 h-fit">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Megaphone className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Broadcast Important Announcement
              </h2>
            </div>

            <form onSubmit={handlePublishAnnouncement} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Announcement Title *
                </label>
                <Input
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Final Demo Day Schedule Update"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Target Audience
                  </label>
                  <select
                    value={annAudience}
                    onChange={(e) => setAnnAudience(e.target.value as any)}
                    className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-medium text-slate-700"
                  >
                    <option value="all">All Users</option>
                    <option value="participant">Participants Only</option>
                    <option value="mentor">Mentors Only</option>
                    <option value="judge">Judges Only</option>
                    <option value="placement_officer">Placement Officers</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Priority</label>
                  <select
                    value={annPriority}
                    onChange={(e) => setAnnPriority(e.target.value as any)}
                    className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-medium text-slate-700"
                  >
                    <option value="important">Important</option>
                    <option value="urgent">Urgent</option>
                    <option value="normal">Normal</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Message *</label>
                <textarea
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  rows={4}
                  placeholder="Share clear instructions, schedule updates, or important dates..."
                  className="w-full rounded-lg border border-input bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Optional Dashboard Link
                </label>
                <Input
                  value={annActionUrl}
                  onChange={(e) => setAnnActionUrl(e.target.value)}
                  placeholder="/participant/notifications"
                  className="h-9 text-xs"
                />
              </div>

              <Button
                type="submit"
                disabled={submittingAnn}
                className="w-full bg-blue-600 hover:bg-blue-700 text-xs font-bold"
              >
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {submittingAnn ? "Sending..." : "Publish & Queue Emails"}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7 p-5 border-slate-200/90 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Published Announcements
            </h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No announcements published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            a.priority === "urgent"
                              ? "destructive"
                              : a.priority === "important"
                              ? "warning"
                              : "info"
                          }
                        >
                          {a.priority}
                        </Badge>
                        <Badge variant="muted" className="capitalize">
                          {a.targetAudience} ({a.recipientCount})
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 whitespace-pre-line">{a.message}</p>
                    <p className="text-[11px] text-slate-400">
                      Published by {a.createdByName} on{" "}
                      {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: QUICK DISPATCH (TASK / SESSION / MENTOR) */}
      {activeTab === "dispatch" && (
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-5 max-w-3xl">
          <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
            <Button
              type="button"
              size="sm"
              variant={dispatchMode === "task" ? "default" : "outline"}
              onClick={() => setDispatchMode("task")}
              className="text-xs"
            >
              <ClipboardCheck className="h-3.5 w-3.5 mr-1.5" />
              Assign Task / Assignment
            </Button>
            <Button
              type="button"
              size="sm"
              variant={dispatchMode === "session" ? "default" : "outline"}
              onClick={() => setDispatchMode("session")}
              className="text-xs"
            >
              <CalendarClock className="h-3.5 w-3.5 mr-1.5" />
              Assign Mentoring Session
            </Button>
            <Button
              type="button"
              size="sm"
              variant={dispatchMode === "mentor" ? "default" : "outline"}
              onClick={() => setDispatchMode("mentor")}
              className="text-xs"
            >
              <Users className="h-3.5 w-3.5 mr-1.5" />
              Assign Mentor to Team
            </Button>
          </div>

          <form onSubmit={handleDispatchSubmit} className="space-y-4">
            {dispatchMode === "task" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Assignment Title *
                    </label>
                    <Input
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="e.g. Week 5 Architecture Review Deck"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Target Team *
                    </label>
                    <select
                      value={taskTeamId}
                      onChange={(e) => setTaskTeamId(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs text-slate-700"
                    >
                      {options.teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.opportunityTitle})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Submission Deadline *
                    </label>
                    <Input
                      type="datetime-local"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Resource / Attachment Link
                    </label>
                    <Input
                      value={taskResourceUrl}
                      onChange={(e) => setTaskResourceUrl(e.target.value)}
                      placeholder="https://docs.hackkro.com/template"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Description &amp; Instructions
                  </label>
                  <textarea
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    rows={3}
                    placeholder="Describe expected deliverable..."
                    className="w-full rounded-lg border border-input bg-white px-3 py-2 text-xs text-slate-800"
                  />
                </div>
              </>
            )}

            {dispatchMode === "session" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Session Title *
                    </label>
                    <Input
                      value={sessTitle}
                      onChange={(e) => setSessTitle(e.target.value)}
                      placeholder="e.g. Checkpoint Mentorship Sync"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Assigned Mentor *
                    </label>
                    <select
                      value={sessMentorId}
                      onChange={(e) => setSessMentorId(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs text-slate-700"
                    >
                      {options.mentors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.email})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Assigned Team *
                    </label>
                    <select
                      value={sessTeamId}
                      onChange={(e) => setSessTeamId(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs text-slate-700"
                    >
                      {options.teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Date &amp; Time *
                    </label>
                    <Input
                      type="datetime-local"
                      value={sessDate}
                      onChange={(e) => setSessDate(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Meeting Link *
                  </label>
                  <Input
                    value={sessLink}
                    onChange={(e) => setSessLink(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </>
            )}

            {dispatchMode === "mentor" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Select Mentor *
                    </label>
                    <select
                      value={assignMentorId}
                      onChange={(e) => setAssignMentorId(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs text-slate-700"
                    >
                      {options.mentors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Select Team *
                    </label>
                    <select
                      value={assignTeamId}
                      onChange={(e) => setAssignTeamId(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-2.5 text-xs text-slate-700"
                    >
                      {options.teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.opportunityTitle})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Project Title
                  </label>
                  <Input
                    value={assignProjectTitle}
                    onChange={(e) => setAssignProjectTitle(e.target.value)}
                    placeholder="Optional project title"
                    className="h-9 text-xs"
                  />
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={dispatching}
              className="bg-blue-600 hover:bg-blue-700 text-xs font-bold"
            >
              <Send className="h-3.5 w-3.5 mr-1.5" />
              {dispatching ? "Dispatching..." : "Create & Queue Email Notification"}
            </Button>
          </form>
        </Card>
      )}

      {/* Email Log Detail Drawer */}
      <DetailDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={selectedLog?.subject || "Email Notification Detail"}
        subtitle={
          selectedLog
            ? `${selectedLog.notificationId} • ${selectedLog.eventType}`
            : undefined
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getStatusVariant(selectedLog.status)}>
                {selectedLog.status}
              </Badge>
              <Badge variant="muted">{selectedLog.templateName}</Badge>
              <Badge variant="info" className="capitalize">
                {selectedLog.recipientRole}
              </Badge>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">Recipient:</span>
                <span className="text-slate-900 font-medium text-right">
                  {selectedLog.recipientName} ({selectedLog.recipientEmail})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">Created:</span>
                <span className="text-slate-800">
                  {new Date(selectedLog.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedLog.sentAt && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Sent At:</span>
                  <span className="text-slate-800">
                    {new Date(selectedLog.sentAt).toLocaleString()}
                  </span>
                </div>
              )}
              {selectedLog.resendEmailId && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Resend ID:</span>
                  <span className="font-mono text-slate-900">
                    {selectedLog.resendEmailId}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">Related Entity:</span>
                <span className="font-mono text-slate-800">
                  {selectedLog.relatedEntityType}:{selectedLog.relatedEntityId}
                </span>
              </div>
            </div>

            {selectedLog.statusReason && (
              <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
                <p className="font-bold text-slate-800 mb-1">Status Reason</p>
                <p className="text-slate-600">{selectedLog.statusReason}</p>
              </div>
            )}

            {selectedLog.errorDetails && (
              <div className="rounded-xl border border-red-200 p-3.5 bg-red-50/50">
                <p className="font-bold text-red-800 mb-1">Error Details</p>
                <p className="text-red-700 font-mono break-words">
                  {selectedLog.errorDetails}
                </p>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
