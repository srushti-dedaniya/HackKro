"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Calendar,
  Trophy,
  Loader2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getAssignedEvents } from "@/lib/judge/api";
import { AssignedEventItem } from "@/types/judge";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

const STATUS_FILTERS = [
  { key: "all", label: "All Events" },
  { key: "upcoming", label: "Upcoming" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
];

export default function JudgeAssignedEventsPage() {
  const [events, setEvents] = React.useState<AssignedEventItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const loadEvents = React.useCallback(async () => {
    setError("");
    try {
      const data = await getAssignedEvents({ search, status: statusFilter });
      setEvents(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load assigned events.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Assigned Events & Rounds
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Competitions and evaluation rounds assigned exclusively to you.
          </p>
        </div>
        <Button onClick={loadEvents} variant="outline" size="sm" className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Search & Status Filters */}
      <Card className="p-4 border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search assigned events or rounds..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
            aria-label="Search assigned events"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === f.key
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : events.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <Trophy className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Assigned Events Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            No events match your current filter criteria, or no rounds have been assigned to you yet.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const dl = getDeadlineInfo(ev.evaluationDeadline);
            return (
              <Card
                key={ev.assignmentId}
                className="p-5 border-slate-200/90 flex flex-col justify-between gap-4 card-hover"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        {ev.category} · {ev.mode}
                      </span>
                      <h2 className="text-base font-bold text-slate-900 mt-0.5">{ev.title}</h2>
                    </div>
                    <Badge
                      variant={
                        ev.status === "active"
                          ? "info"
                          : ev.status === "completed"
                          ? "success"
                          : "warning"
                      }
                    >
                      {ev.status.charAt(0).toUpperCase() + ev.status.slice(1)}
                    </Badge>
                  </div>

                  <p className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-1.5">
                    Assigned Round: <span className="text-blue-700">{ev.round}</span>
                  </p>

                  <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="text-sm font-extrabold text-slate-900">{ev.totalSubmissions}</p>
                      <p className="text-[11px] text-slate-500">Total</p>
                    </div>
                    <div className="rounded-lg bg-amber-50/60 p-2 border border-amber-100">
                      <p className="text-sm font-extrabold text-amber-700">{ev.pendingReviews}</p>
                      <p className="text-[11px] text-amber-700">Pending</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50/60 p-2 border border-emerald-100">
                      <p className="text-sm font-extrabold text-emerald-700">
                        {ev.completedReviews}
                      </p>
                      <p className="text-[11px] text-emerald-700">Completed</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Due {formatDate(ev.evaluationDeadline)} ·{" "}
                      <strong className={dl.tone === "urgent" || dl.tone === "soon" ? "text-amber-600" : "text-slate-700"}>
                        {dl.text}
                      </strong>
                    </span>
                  </div>

                  <Button asChild size="sm">
                    <Link
                      href={`/judge/submissions?eventId=${encodeURIComponent(
                        ev.opportunityId
                      )}&round=${encodeURIComponent(ev.round)}`}
                      className="flex items-center gap-1"
                    >
                      View Submissions
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
