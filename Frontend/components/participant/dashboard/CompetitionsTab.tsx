"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Trophy,
  ClipboardCheck,
  Clock,
  Users,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Registration, Team } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

interface CompetitionsTabProps {
  registrations: Registration[];
  teams: Team[];
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export function CompetitionsTab({
  registrations,
  teams,
  onRefresh,
  isRefreshing,
}: CompetitionsTabProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "upcoming" | "live" | "past">("all");

  const getPhase = (reg: Registration): "live" | "upcoming" | "past" => {
    const op = reg.opportunity;
    if (!op) return "past";
    const now = new Date().getTime();
    const start = new Date(op.startDate).getTime();
    const end = new Date(op.endDate).getTime();

    if (op.status === "ongoing" || (start <= now && now <= end)) return "live";
    if (start > now) return "upcoming";
    return "past";
  };

  const filteredRegistrations = React.useMemo(() => {
    return registrations.filter((reg) => {
      const op = reg.opportunity;
      if (!op) return false;

      // Status filter
      if (statusFilter !== "all") {
        const phase = getPhase(reg);
        if (phase !== statusFilter) return false;
      }

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const team = teams.find((t) => t.opportunityId === op.id);
        const matchTitle = op.title.toLowerCase().includes(q);
        const matchPass = reg.passId?.toLowerCase().includes(q);
        const matchTeam = team?.name?.toLowerCase().includes(q);
        const matchOrganizer = op.organizer?.toLowerCase().includes(q);

        if (!matchTitle && !matchPass && !matchTeam && !matchOrganizer) {
          return false;
        }
      }

      return true;
    });
  }, [registrations, teams, statusFilter, search]);

  const FILTERS = [
    { key: "all", label: "All" },
    { key: "upcoming", label: "Upcoming" },
    { key: "live", label: "Live" },
    { key: "past", label: "Past" },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Search and Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            placeholder="Search by event title, pass ID or team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9.5 h-10 bg-white border-slate-200 rounded-lg text-sm"
          />
        </div>

        {/* Filter Buttons & Refresh */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1 shadow-2xs">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === f.key
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-9 px-3 gap-1.5 text-xs font-semibold border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs"
            title="Refresh dashboard data"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Competitions List or Empty State */}
      {filteredRegistrations.length > 0 ? (
        <div className="space-y-3">
          {filteredRegistrations.map((reg) => {
            const op = reg.opportunity;
            if (!op) return null;
            const phase = getPhase(reg);
            const deadline = getDeadlineInfo(op.registrationDeadline);
            const team = teams.find((t) => t.opportunityId === op.id);

            const phaseBadge = {
              live: <Badge variant="success">Live</Badge>,
              upcoming: <Badge variant="info">Upcoming</Badge>,
              past: <Badge variant="muted">Past</Badge>,
            }[phase];

            return (
              <div
                key={reg.id}
                className="group flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs hover:border-blue-200 hover:shadow-xs transition-all"
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100/80">
                    <Trophy className="h-5 w-5" />
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/participant/opportunities/${op.id}`}
                        className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                      >
                        {op.title}
                      </Link>
                      <Badge variant="outline" className="text-xs bg-slate-50 text-slate-700">
                        {reg.status === "registered" ? "Registered" : reg.status}
                      </Badge>
                      {phaseBadge}
                    </div>

                    <p className="text-xs text-slate-500 font-medium">
                      by {op.organizer} · {op.mode} ({op.location})
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-0.5">
                      {reg.passId && (
                        <div className="flex items-center gap-1.5">
                          <ClipboardCheck className="h-3.5 w-3.5 text-slate-400" />
                          <span>Pass ID:</span>
                          <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                            {reg.passId}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span
                          className={
                            deadline.tone === "urgent"
                              ? "text-red-600 font-semibold"
                              : deadline.tone === "soon"
                              ? "text-amber-700 font-medium"
                              : "text-slate-600"
                          }
                        >
                          {deadline.text} · {formatDate(op.registrationDeadline)}
                        </span>
                      </div>

                      {team && (
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-blue-500" />
                          <span className="font-semibold text-blue-700">Team: {team.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="text-xs font-semibold border-slate-200 bg-white hover:bg-slate-50"
                  >
                    <Link href={`/participant/opportunities/${op.id}`}>
                      View Details
                      <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : registrations.length === 0 ? (
        /* Strict requirement empty state when no registrations exist */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-2xs">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4 ring-8 ring-blue-50/50">
            <Trophy className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No Competitions Found</h3>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            You haven&apos;t registered for any events yet. Explore national hackathons and showcase your skills!
          </p>
          <Button asChild className="font-semibold shadow-xs bg-blue-600 hover:bg-blue-700">
            <Link href="/participant/explore">
              Explore National Hackathons &amp; Challenges
            </Link>
          </Button>
        </div>
      ) : (
        /* Filter produced zero results */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 mb-3">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">No Competitions Match</h3>
          <p className="text-xs text-slate-500 mb-4">
            Try adjusting your search query or reset the status filter.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
            }}
            className="text-xs font-semibold"
          >
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  );
}

