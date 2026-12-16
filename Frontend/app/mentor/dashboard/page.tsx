"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  CalendarClock,
  MessageSquarePlus,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
  RefreshCw,
  Compass,
  Clock,
  ExternalLink,
  MessageSquareText,
  Trophy,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getMentorDashboard } from "@/lib/mentor/api";
import { getMe } from "@/lib/participant/api";
import { MentorDashboardData, TeamHealthStatus } from "@/types/mentor";
import { ParticipantProfile } from "@/types/participant";
import { formatDate } from "@/lib/participant/utils";

function getTeamStatusVariant(status: TeamHealthStatus) {
  if (status === "Completed" || status === "On Track") return "success";
  if (status === "Needs Attention") return "warning";
  return "destructive";
}

export default function MentorDashboardPage() {
  const [mentor, setMentor] = React.useState<ParticipantProfile | null>(null);
  const [data, setData] = React.useState<MentorDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadDashboard = React.useCallback(async () => {
    setError("");
    try {
      const [meData, dashData] = await Promise.all([getMe(), getMentorDashboard()]);
      setMentor(meData);
      setData(dashData);
    } catch (err: any) {
      setError(err?.message || "Failed to load mentor dashboard.");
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
          <p className="text-sm font-medium">Loading Mentor Workspace...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-8 text-center border-red-200 bg-red-50/50">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">
            Unable to load Mentor Dashboard
          </h2>
          <p className="text-sm text-slate-600 mt-1 mb-4">{error}</p>
          <Button onClick={loadDashboard} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const { stats, assignedTeams, upcomingSessions, recentActivities } = data;

  const statCards = [
    {
      label: "Assigned Teams",
      value: stats.totalAssignedTeams,
      description: "Active squads you mentor",
      icon: Users,
      iconColor: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Upcoming Sessions",
      value: stats.upcomingSessionsCount,
      description: `${stats.unreadDoubtsCount} unread team doubt${
        stats.unreadDoubtsCount === 1 ? "" : "s"
      }`,
      icon: CalendarClock,
      iconColor: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
    {
      label: "Pending Feedback",
      value: stats.pendingFeedbackCount,
      description: "Teams or sessions awaiting remarks",
      icon: MessageSquarePlus,
      iconColor: "text-amber-600 bg-amber-50 border-amber-100",
    },
    {
      label: "Completed Sessions",
      value: stats.completedSessionsCount,
      description: "Conducted mentoring check-ins",
      icon: CheckCircle2,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact Welcome Header matching Judge & Placement Overview */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {mentor?.fullName || "Mentor"}
            </h1>
            <Badge variant="warning" className="py-0.5">
              <Compass className="h-3.5 w-3.5" />
              {mentor?.availabilityStatus || "Available"}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {[mentor?.designation, mentor?.organization].filter(Boolean).join(" · ") ||
              "HackKro Official Mentor Workspace"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link href="/mentor/teams">Assigned Teams</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/mentor/doubts" className="flex items-center gap-1.5">
              <MessageSquareText className="h-3.5 w-3.5" />
              Doubts ({stats.unreadDoubtsCount})
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/mentor/sessions" className="flex items-center gap-1.5">
              Schedule Session
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Card
              key={idx}
              className="p-4 sm:p-5 flex flex-col justify-between gap-3 border-slate-200/90"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${stat.iconColor}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 font-medium">{stat.description}</p>
            </Card>
          );
        })}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Assigned Teams + Upcoming Sessions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Assigned Teams */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Assigned Teams &amp; Progress
                </h2>
              </div>
              <Link
                href="/mentor/teams"
                className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {assignedTeams.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No teams assigned to your mentor workspace yet.
              </div>
            ) : (
              <div className="space-y-3">
                {assignedTeams.map((team) => (
                  <div
                    key={team.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3 hover:border-blue-200 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            {team.teamName}
                          </h3>
                          <Badge variant={getTeamStatusVariant(team.status)}>
                            {team.status}
                          </Badge>
                        </div>
                        <p className="text-xs font-medium text-blue-700 mt-0.5 truncate">
                          {team.projectTitle} · {team.eventTitle}
                        </p>
                      </div>
                      <Button asChild variant="outline" size="sm" className="shrink-0">
                        <Link href={`/mentor/teams/${team.id}`}>Track Progress</Link>
                      </Button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 font-medium">
                        <span>
                          Milestones: {team.completedMilestones}/{team.totalMilestones}
                        </span>
                        <span className="font-bold text-slate-800">
                          {team.progressPercent}%
                        </span>
                      </div>
                      <Progress value={team.progressPercent} className="h-1.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Upcoming Mentoring Sessions */}
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Upcoming Mentoring Sessions
                </h2>
              </div>
              <Link
                href="/mentor/sessions"
                className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
              >
                Manage Schedule <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No upcoming sessions scheduled. Create one from the Sessions page.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {sess.title}
                        </span>
                        <Badge variant="info" className="text-[11px]">
                          {sess.sessionType === "group" ? "Group Session" : "1:1"}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        Teams: {sess.teams.map((t) => t.name).join(", ")} ·{" "}
                        {sess.durationMinutes} mins
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(sess.scheduledAt).toLocaleString()}
                      </p>
                    </div>

                    <Button asChild size="sm" variant="outline" className="shrink-0">
                      <a
                        href={sess.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Join Link
                        <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                      </a>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Quick Actions & Recent Activity */}
        <div className="space-y-6">
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-2.5">
              <Button asChild variant="outline" className="justify-start h-10">
                <Link href="/mentor/sessions">
                  <CalendarClock className="h-4 w-4 mr-2 text-blue-600" />
                  Schedule 1:1 or Group Session
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start h-10">
                <Link href="/mentor/doubts">
                  <MessageSquareText className="h-4 w-4 mr-2 text-indigo-600" />
                  Reply to Team Doubts ({stats.unreadDoubtsCount})
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start h-10">
                <Link href="/mentor/feedback">
                  <MessageSquarePlus className="h-4 w-4 mr-2 text-amber-600" />
                  Submit Feedback &amp; Remarks
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start h-10">
                <Link href="/mentor/profile">
                  <Compass className="h-4 w-4 mr-2 text-emerald-600" />
                  Update Expertise &amp; Availability
                </Link>
              </Button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
              <Link
                href="/mentor/analytics"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Analytics
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500">
                Your session, milestone, and feedback updates will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 space-y-1"
                  >
                    <p className="text-xs font-bold text-slate-800">{act.title}</p>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {act.subtitle}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatDate(act.timestamp)}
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
