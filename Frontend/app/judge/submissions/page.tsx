"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  FileText,
  ExternalLink,
  Loader2,
  AlertCircle,
  RefreshCw,
  Filter,
  Shield,
  Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getAssignedEvents, getAssignedSubmissions } from "@/lib/judge/api";
import { AssignedEventItem, JudgeSubmissionItem } from "@/types/judge";
import { formatDate } from "@/lib/participant/utils";

const EVAL_STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "draft", label: "Draft" },
  { key: "evaluated", label: "Evaluated" },
];

function JudgeSubmissionsContent() {
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("eventId") || "all";
  const initialRound = searchParams.get("round") || "all";

  const [events, setEvents] = React.useState<AssignedEventItem[]>([]);
  const [submissions, setSubmissions] = React.useState<JudgeSubmissionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [search, setSearch] = React.useState("");
  const [eventId, setEventId] = React.useState(initialEventId);
  const [round, setRound] = React.useState(initialRound);
  const [reviewStatus, setReviewStatus] = React.useState("all");
  const [evaluationStatus, setEvaluationStatus] = React.useState("all");

  const loadQueue = React.useCallback(async () => {
    setError("");
    try {
      const [evData, subData] = await Promise.all([
        getAssignedEvents(),
        getAssignedSubmissions({
          search,
          eventId,
          round,
          reviewStatus,
          evaluationStatus,
        }),
      ]);
      setEvents(evData);
      setSubmissions(subData);
    } catch (err: any) {
      setError(err?.message || "Failed to load submissions queue.");
    } finally {
      setLoading(false);
    }
  }, [search, eventId, round, reviewStatus, evaluationStatus]);

  React.useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  // Unique event options and round options from assigned events
  const uniqueEvents = React.useMemo(() => {
    const map = new Map<string, string>();
    events.forEach((e) => map.set(e.opportunityId, e.title));
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [events]);

  const availableRounds = React.useMemo(() => {
    return Array.from(
      new Set(
        events
          .filter((e) => eventId === "all" || e.opportunityId === eventId)
          .map((e) => e.round)
      )
    );
  }, [events, eventId]);

  const handleResetFilters = () => {
    setSearch("");
    setEventId("all");
    setRound("all");
    setReviewStatus("all");
    setEvaluationStatus("all");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Submission Review Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Review deliverables for your assigned competition rounds. Blind judging privacy is enforced.
          </p>
        </div>
        <Button onClick={loadQueue} variant="outline" size="sm" className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh Queue
        </Button>
      </div>

      {/* Filters Panel */}
      <Card className="p-4 border-slate-200/90 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by team name, submission ID, event, or round..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
              aria-label="Search submissions"
            />
          </div>

          <select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setRound("all");
            }}
            aria-label="Filter by assigned event"
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Assigned Events</option>
            {uniqueEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            value={round}
            onChange={(e) => setRound(e.target.value)}
            aria-label="Filter by assigned round"
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Assigned Rounds</option>
            {availableRounds.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" />
              Evaluation:
            </span>
            {EVAL_STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setEvaluationStatus(f.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  evaluationStatus === f.key
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
              aria-label="Filter by review status"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Review Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="review">In Review</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="selected">Selected</option>
              <option value="rejected">Rejected</option>
            </select>

            {(search || eventId !== "all" || round !== "all" || reviewStatus !== "all" || evaluationStatus !== "all") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-blue-600 hover:underline px-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Queue Results */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Submissions Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            No assigned submissions match your current filters.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => {
            const actionLabel =
              sub.evaluationStatus === "final"
                ? "View Evaluation"
                : sub.evaluationStatus === "draft"
                ? "Continue Evaluation"
                : "Evaluate";

            return (
              <Card
                key={sub.id}
                className="p-4 sm:p-5 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                      {sub.submissionCode}
                    </span>

                    <Badge variant="info" className="text-[11px] font-semibold">
                      <Users className="h-3 w-3" />
                      {sub.submitterLabel}
                    </Badge>

                    <Badge
                      variant={
                        sub.evaluationStatus === "final"
                          ? "success"
                          : sub.evaluationStatus === "draft"
                          ? "warning"
                          : "muted"
                      }
                    >
                      {sub.evaluationStatus === "final"
                        ? `Evaluated (${sub.myTotalScore}/${sub.maxPossibleScore})`
                        : sub.evaluationStatus === "draft"
                        ? `Draft (${sub.myTotalScore}/${sub.maxPossibleScore})`
                        : "Pending Evaluation"}
                    </Badge>

                    <Badge variant="outline" className="capitalize text-[11px]">
                      Review: {sub.reviewStatus}
                    </Badge>

                    {sub.isBlind && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        <Shield className="h-3 w-3" />
                        Blind Mode
                      </span>
                    )}
                  </div>

                  <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {sub.opportunityTitle} · <span className="text-blue-700">{sub.round}</span>
                  </h2>

                  <p className="text-xs text-slate-600 line-clamp-1">
                    {sub.notes || "No author notes provided."}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                    <span>Entry: {sub.submitterLabel}</span>
                    <span>·</span>
                    <span>Submitted: {formatDate(sub.submittedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {sub.value && sub.value.startsWith("http") && (
                    <Button asChild variant="outline" size="sm">
                      <a href={sub.value} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        Open Link
                      </a>
                    </Button>
                  )}

                  <Button
                    asChild
                    size="sm"
                    variant={
                      sub.evaluationStatus === "final"
                        ? "outline"
                        : sub.evaluationStatus === "draft"
                        ? "subtle"
                        : "default"
                    }
                  >
                    <Link href={`/judge/submissions/${sub.id}`}>{actionLabel}</Link>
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

export default function JudgeSubmissionsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <JudgeSubmissionsContent />
    </React.Suspense>
  );
}
