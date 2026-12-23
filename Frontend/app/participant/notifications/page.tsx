"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Info,
  ClipboardList,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getNotifications,
  getMyAssignedTasks,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/participant/api";
import { ParticipantNotification, AssignedTask } from "@/types/participant";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function NotificationsPage() {
  const [notifications, setNotifications] = React.useState<ParticipantNotification[]>([]);
  const [tasks, setTasks] = React.useState<AssignedTask[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<string>("all");

  const loadData = React.useCallback(async () => {
    try {
      const [data, assignedTasks] = await Promise.all([
        getNotifications(),
        getMyAssignedTasks(),
      ]);
      setNotifications(data);
      setTasks(assignedTasks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
    const handleStorage = () => loadData();
    window.addEventListener("hk_storage_update", handleStorage);
    return () => window.removeEventListener("hk_storage_update", handleStorage);
  }, [loadData]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const filteredNotifications = React.useMemo(() => {
    if (filter === "all") return notifications;
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getNotifIcon = (type: ParticipantNotification["type"]) => {
    switch (type) {
      case "registration":
        return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
      case "round":
        return <Calendar className="h-5 w-5 text-blue-600" />;
      case "reminder":
        return <AlertTriangle className="h-5 w-5 text-amber-600" />;
      case "update":
      default:
        return <Info className="h-5 w-5 text-indigo-600" />;
    }
  };

  const FILTERS = [
    { key: "all", label: "All" },
    { key: "unread", label: `Unread (${unreadCount})` },
    { key: "registration", label: "Registrations" },
    { key: "round", label: "Rounds" },
    { key: "reminder", label: "Reminders" },
    { key: "update", label: "Updates" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time competition announcements, round milestone dates, and team invites.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            className="text-xs font-semibold border-slate-200 bg-white hover:bg-slate-50 self-start sm:self-auto gap-1.5"
          >
            <CheckCheck className="h-3.5 w-3.5 text-blue-600" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200/90 rounded-xl p-1.5 shadow-2xs">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filter === f.key
                ? "bg-blue-50 text-blue-700 font-bold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Assigned Tasks & Deadlines (when assigned by Mentor or Admin) */}
      {tasks.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-blue-600" />
              Assigned Tasks &amp; Deadlines ({tasks.length})
            </h2>
            <Link
              href="/participant/submissions"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Open Submissions
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {task.title}
                  </p>
                  <Badge
                    variant={
                      task.status === "cancelled"
                        ? "destructive"
                        : task.status === "completed"
                        ? "success"
                        : "info"
                    }
                  >
                    {task.status}
                  </Badge>
                </div>
                {task.description && (
                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {task.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                  <span>
                    Due: {formatDate(task.dueDate)} &bull; By {task.assignedByName}
                  </span>
                  {task.resourceUrl && (
                    <a
                      href={task.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
                    >
                      Resource
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notification Items List */}
      {filteredNotifications.length > 0 ? (
        <div className="space-y-3">
          {filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => !notif.read && handleMarkRead(notif.id)}
              className={`flex items-start gap-4 rounded-xl border p-4 sm:p-5 transition-all cursor-pointer ${
                notif.read
                  ? "bg-white border-slate-200/90 shadow-2xs opacity-85 hover:opacity-100"
                  : "bg-blue-50/40 border-blue-200 shadow-xs ring-1 ring-blue-500/10"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${
                  notif.read ? "bg-slate-50 border-slate-200" : "bg-white border-blue-100"
                }`}
              >
                {getNotifIcon(notif.type)}
              </div>

              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    {notif.title}
                    {!notif.read && (
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                    )}
                  </h4>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatDate(notif.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {notif.message}
                </p>

                <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400 capitalize">
                  <span>Category: {notif.type}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
            <Bell className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            No Notifications Found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm">
            {filter !== "all"
              ? "No notifications matching this filter category."
              : "You are all caught up! When organizers share updates or deadlines approach, they will appear here."}
          </p>
        </div>
      )}
    </div>
  );
}

