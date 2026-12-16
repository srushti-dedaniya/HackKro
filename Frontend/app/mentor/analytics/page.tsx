"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  Users,
  Star,
  CalendarClock,
  Loader2,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getMentorAnalytics } from "@/lib/mentor/api";
import { MentorAnalyticsData } from "@/types/mentor";

export default function MentorAnalyticsPage() {
  const [data, setData] = React.useState<MentorAnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    async function load() {
      try {
        const res = await getMentorAnalytics();
        setData(res);
      } catch (err: any) {
        setError(err?.message || "Failed to load mentor analytics.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      </div>
    );
  }

  const { overview, ratingDistribution, teamProgressOverview, sessionHistory } = data;
  const maxRatingCount = Math.max(1, ...ratingDistribution.map((r) => r.count));

  const kpis = [
    {
      label: "Sessions Conducted",
      value: overview.totalSessionsConducted,
      sub: `${overview.upcomingSessions} upcoming · ${overview.cancelledSessions} cancelled`,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
    {
      label: "Mentoring Hours",
      value: `${overview.totalMentoringHours} hrs`,
      sub: "Completed live guidance time",
      icon: Clock,
      color: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Teams Mentored",
      value: overview.teamsMentored,
      sub: "Scoped assigned squads",
      icon: Users,
      color: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
    {
      label: "Average Feedback",
      value: overview.averageRating > 0 ? `${overview.averageRating}/5` : "—",
      sub: `${overview.totalFeedbackCount} total feedback submissions`,
      icon: Star,
      color: "text-amber-600 bg-amber-50 border-amber-100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Session History &amp; Analytics
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Review total mentoring hours, session breakdown, team progress, and feedback summaries.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <Card key={idx} className="p-4 sm:p-5 border-slate-200/90 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {k.label}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                    {k.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${k.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500">{k.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts / Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Team Progress Overview */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Team Progress Overview
            </h2>
          </div>

          {teamProgressOverview.length === 0 ? (
            <p className="text-xs text-slate-500">No assigned teams yet.</p>
          ) : (
            <div className="space-y-4">
              {teamProgressOverview.map((tp) => (
                <div key={tp.teamId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <Link
                      href={`/mentor/teams/${tp.teamId}`}
                      className="font-bold text-slate-900 hover:text-blue-600 truncate"
                    >
                      {tp.teamName} ·{" "}
                      <span className="font-medium text-slate-500">{tp.projectTitle}</span>
                    </Link>
                    <span className="font-extrabold text-blue-600 shrink-0">
                      {tp.progressPercent}%
                    </span>
                  </div>
                  <Progress value={tp.progressPercent} className="h-2" />
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {tp.completedMilestones}/{tp.totalMilestones} milestones · {tp.feedbackCount}{" "}
                      feedback
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {tp.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Feedback Summary & Session Status Breakdown */}
        <Card className="p-5 sm:p-6 border-slate-200/90 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Feedback Rating Summary
            </h2>
            <div className="space-y-2.5">
              {ratingDistribution.map((r) => (
                <div key={r.rating} className="flex items-center gap-3 text-xs">
                  <span className="w-12 font-semibold text-slate-700">
                    {r.rating} Star{r.rating === 1 ? "" : "s"}
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${(r.count / maxRatingCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-bold text-slate-700">{r.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Session Breakdown
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <p className="text-lg font-extrabold text-emerald-700">
                  {overview.completedSessions}
                </p>
                <p className="text-[11px] font-semibold text-emerald-800">Completed</p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                <p className="text-lg font-extrabold text-blue-700">
                  {overview.upcomingSessions}
                </p>
                <p className="text-[11px] font-semibold text-blue-800">Upcoming</p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/60 p-3">
                <p className="text-lg font-extrabold text-red-700">
                  {overview.cancelledSessions}
                </p>
                <p className="text-[11px] font-semibold text-red-800">Cancelled</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Session History Log */}
      <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Complete Session History</h2>
        </div>

        {sessionHistory.length === 0 ? (
          <p className="text-xs text-slate-500">No session history recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-3 font-semibold">Session</th>
                  <th className="py-3 px-3 font-semibold">Format</th>
                  <th className="py-3 px-3 font-semibold">Teams</th>
                  <th className="py-3 px-3 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-3 font-semibold">Duration</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessionHistory.map((sh) => (
                  <tr key={sh.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-900">{sh.title}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {sh.sessionType === "group" ? "Group" : "1:1"}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {sh.teamNames.join(", ")}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {new Date(sh.scheduledAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {sh.durationMinutes} min
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={
                          sh.status === "completed"
                            ? "success"
                            : sh.status === "cancelled"
                            ? "destructive"
                            : "info"
                        }
                      >
                        {sh.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
