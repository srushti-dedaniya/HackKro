"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Users,
  Trophy,
  ArrowRight,
  Loader2,
  AlertCircle,
  MessageSquareText,
  FileCheck2,
  Crown,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { listAssignedTeams } from "@/lib/mentor/api";
import { AssignedTeamItem, TeamHealthStatus } from "@/types/mentor";

function getTeamStatusVariant(status: TeamHealthStatus) {
  if (status === "Completed" || status === "On Track") return "success";
  if (status === "Needs Attention") return "warning";
  return "destructive";
}

export default function MentorTeamsPage() {
  const [teams, setTeams] = React.useState<AssignedTeamItem[]>([]);
  const [events, setEvents] = React.useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [eventId, setEventId] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const loadTeams = React.useCallback(async () => {
    setError("");
    try {
      const data = await listAssignedTeams({
        search,
        eventId,
        status: statusFilter,
      });
      setTeams(data.teams);
      setEvents(data.events);
    } catch (err: any) {
      setError(err?.message || "Failed to load assigned teams.");
    } finally {
      setLoading(false);
    }
  }, [search, eventId, statusFilter]);

  React.useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const STATUS_OPTIONS = ["all", "On Track", "Needs Attention", "At Risk", "Completed"];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Assigned Teams
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            View teams assigned to you, review project details, and monitor milestone progress.
          </p>
        </div>

        <Button asChild size="sm" variant="outline" className="w-fit">
          <Link href="/mentor/sessions">Schedule Team Session</Link>
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="p-4 border-slate-200/90 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by team name, project title, member, or event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            aria-label="Filter by event"
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Hackathon Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {STATUS_OPTIONS.map((st) => (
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
              {st === "all" ? "All Statuses" : st}
            </button>
          ))}
        </div>
      </Card>

      {/* Teams Grid */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : teams.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Assigned Teams Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            No teams assigned to your mentor workspace match your current filters.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {teams.map((team) => (
            <Card
              key={team.id}
              className="p-5 sm:p-6 border-slate-200/90 flex flex-col justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        {team.teamName}
                      </h2>
                      <Badge variant={getTeamStatusVariant(team.status)}>
                        {team.status}
                      </Badge>
                      {team.unreadDoubtsCount > 0 && (
                        <Badge variant="info" className="text-[11px]">
                          {team.unreadDoubtsCount} Unread Doubt
                          {team.unreadDoubtsCount === 1 ? "" : "s"}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1 mt-1">
                      <Trophy className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      {team.eventName}
                    </p>
                  </div>

                  <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                    {team.teamCode}
                  </span>
                </div>

                {/* Project Info */}
                <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3.5 space-y-1">
                  <p className="text-xs font-bold text-slate-800">{team.projectTitle}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {team.projectDescription || "Hackathon build project in progress."}
                  </p>
                </div>

                {/* Team Leader & Members */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                    <Crown className="h-3.5 w-3.5 text-amber-500" />
                    Leader:{" "}
                    <span className="font-bold text-slate-800">{team.leaderName}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {team.members.map((m, idx) => (
                      <Badge key={idx} variant="outline" className="text-[11px]">
                        {m.name} {m.role === "leader" ? "(Lead)" : ""}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      Project Progress ({team.completedMilestones}/{team.totalMilestones}{" "}
                      milestones)
                    </span>
                    <span className="font-extrabold text-blue-600">
                      {team.progressPercent}%
                    </span>
                  </div>
                  <Progress value={team.progressPercent} className="h-2" />
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <FileCheck2 className="h-3.5 w-3.5 text-slate-400" />
                  {team.submissionsCount} Submission
                  {team.submissionsCount === 1 ? "" : "s"}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/mentor/doubts?teamId=${team.id}`}>
                      <MessageSquareText className="h-3.5 w-3.5 mr-1.5" />
                      Chat
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/mentor/teams/${team.id}`}>
                      View Details
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
