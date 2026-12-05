"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  ClipboardList,
  Clock,
  CheckCircle2,
  FileText,
  ArrowRight,
  Loader2,
  AlertCircle,
  Trophy,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getJudgeDashboard } from "@/lib/judge/api";
import { getMe } from "@/lib/participant/api";
import { JudgeDashboardData } from "@/types/judge";
import { ParticipantProfile } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

export default function JudgeDashboardPage() {
  const [judge, setJudge] = React.useState<ParticipantProfile | null>(null);
  const [data, setData] = React.useState<JudgeDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadDashboard = React.useCallback(async () => {
    setError("");
    try {
      const [meData, dashData] = await Promise.all([getMe(), getJudgeDashboard()]);
      setJudge(meData);
      setData(dashData);
    } catch (err: any) {
      setError(err?.message || "Failed to load judge dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium">Loading Judge Workspace...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-8 text-center border-red-200 bg-red-50/50">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Unable to load Judge Dashboard</h2>
          <p className="text-sm text-slate-600 mt-1 mb-4">{error}</p>
          <Button onClick={loadDashboard} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const { summary, assignedEvents, upcomingDeadlines, pendingSubmissions, recentActivity } = data;

  const stats = [
    {
      label: "Assigned Events",
      value: summary.totalAssignedEvents,
      description: `${summary.assignedRoundsCount} Assigned Round${summary.assignedRoundsCount === 1 ? "" : "s"}`,
      icon: Trophy,
      iconColor: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Assigned Submissions",
      value: summary.totalAssignedSubmissions,
      description: "Scoped to your rounds",
      icon: FileText,
      iconColor: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
    {
      label: "Pending Reviews",
      value: summary.pendingReviews + summary.draftEvaluations,
      description: `${summary.draftEvaluations} saved as draft`,
      icon: Clock,
      iconColor: "text-amber-600 bg-amber-50 border-amber-100",
    },
    {
      label: "Completed Evaluations",
      value: summary.completedEvaluations,
      description: `${summary.upcomingDeadlinesCount} upcoming deadline${summary.upcomingDeadlinesCount === 1 ? "" : "s"}`,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact Evaluator Welcome Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {judge?.fullName || "Judge"}
            </h1>
            <Badge variant="info" className="py-0.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Evaluator
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {[judge?.designation, judge?.organization].filter(Boolean).join(" · ") ||
              "Review assigned submissions and submit rubric-based evaluations."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button asChild variant="outline" size="sm">
            <Link href="/judge/events">View Assigned Events</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/judge/submissions" className="flex items-center gap-1.5">
              Start Reviewing
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card
              key={idx}
              className="p-4 sm:p-5 flex items-center justify-between border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-500 font-medium">{stat.description}</p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl border ${stat.iconColor} shadow-2xs shrink-0`}
              >
                <Icon className="h-6 w-6" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Assigned Events & Pending Reviews */}
        <div className="lg:col-span-2 space-y-6">
          {/* Assigned Events Section */}
          <Card className="p-5 sm:p-6 border-slate-200/90">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Assigned Events & Rounds
                </h2>
                <p className="text-xs text-slate-500">
                  Only events and rounds explicitly assigned to your account
                </p>
              </div>
              <Link
                href="/judge/events"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                All Events
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {assignedEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <Trophy className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Assigned Events</p>
                <p className="text-xs text-slate-500 mt-1">
                  You have not been assigned to any competition rounds yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {assignedEvents.map((ev) => {
                  const deadlineInfo = getDeadlineInfo(ev.evaluationDeadline);
                  return (
                    <div
                      key={ev.assignmentId}
                      className="rounded-xl border border-slate-200/90 p-4 hover:border-blue-200 hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {ev.title}
                          </h3>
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
                        <p className="text-xs font-medium text-slate-700">
                          Round: <span className="text-blue-700">{ev.round}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            Deadline: {formatDate(ev.evaluationDeadline)} ({deadlineInfo.text})
                          </span>
                          <span>·</span>
                          <span>
                            {ev.completedReviews}/{ev.totalSubmissions} evaluated
                          </span>
                        </div>
                      </div>

                      <Button asChild variant="outline" size="sm" className="shrink-0">
                        <Link
                          href={`/judge/submissions?eventId=${encodeURIComponent(
                            ev.opportunityId
                          )}&round=${encodeURIComponent(ev.round)}`}
                        >
                          Open Queue ({ev.pendingReviews} pending)
                        </Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Pending Reviews Section */}
          <Card className="p-5 sm:p-6 border-slate-200/90">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Pending Reviews Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Submissions awaiting evaluation or draft completion
                </p>
              </div>
              <Link
                href="/judge/submissions"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                Full Queue
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingSubmissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">All Caught Up!</p>
                <p className="text-xs text-slate-500 mt-1">
                  You have no pending or draft reviews in your queue.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-slate-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-200 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {sub.submissionCode}
                        </span>
                        <Badge variant="info" className="text-[11px]">
                          <Users className="h-3 w-3" />
                          {sub.submitterLabel}
                        </Badge>
                        <Badge
                          variant={sub.evaluationStatus === "draft" ? "warning" : "muted"}
                        >
                          {sub.evaluationStatus === "draft" ? "Draft Saved" : "Pending Review"}
                        </Badge>
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {sub.opportunityTitle} — {sub.round}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {sub.notes ? `${sub.notes} · ` : ""}Submitted {formatDate(sub.submittedAt)}
                      </p>
                    </div>

                    <Button asChild size="sm" variant={sub.evaluationStatus === "draft" ? "subtle" : "default"} className="shrink-0">
                      <Link href={`/judge/submissions/${sub.id}`}>
                        {sub.evaluationStatus === "draft" ? "Continue Draft" : "Evaluate"}
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (1/3): Deadlines & Recent Evaluation Activity */}
        <div className="space-y-6">
          {/* Upcoming Deadlines */}
          <Card className="p-5 border-slate-200/90">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-600" />
                Upcoming Deadlines
              </h2>
              <Link href="/judge/events" className="text-xs font-semibold text-blue-600 hover:underline">
                View All
              </Link>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No upcoming evaluation deadlines.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((d) => {
                  const dl = getDeadlineInfo(d.evaluationDeadline);
                  return (
                    <div
                      key={d.assignmentId}
                      className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1"
                    >
                      <p className="text-xs font-bold text-slate-800 truncate">{d.title}</p>
                      <p className="text-[11px] text-slate-600 truncate">{d.round}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-semibold text-amber-700">
                          {dl.text}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {d.pendingReviews} left
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Recent Evaluation Activity */}
          <Card className="p-5 border-slate-200/90">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-blue-600" />
                Recent Evaluation Activity
              </h2>
              <Link href="/judge/history" className="text-xs font-semibold text-blue-600 hover:underline">
                History
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No evaluation activity recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((act) => (
                  <Link
                    key={act.id}
                    href={`/judge/submissions/${act.submissionId}`}
                    className="block rounded-lg border border-slate-200/80 p-3 hover:border-blue-200 hover:bg-blue-50/20 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-slate-700">
                        {act.submissionCode}
                      </span>
                      <Badge variant={act.status === "final" ? "success" : "warning"}>
                        {act.status === "final" ? "Final" : "Draft"}
                      </Badge>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 truncate mt-1">
                      {act.eventTitle}
                    </p>
                    {act.submitterLabel && (
                      <p className="text-[11px] font-medium text-blue-700 truncate mt-0.5">
                        {act.submitterLabel}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>
                        Score: {act.totalScore}/{act.maxPossibleScore}
                      </span>
                      <span>{formatDate(act.updatedAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
