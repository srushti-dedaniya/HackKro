"use client";

import * as React from "react";
import Link from "next/link";
import {
  Trophy,
  Calendar,
  Clock,
  ClipboardCheck,
  CheckCircle2,
  CircleDot,
  UploadCloud,
  ExternalLink,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitProjectModal } from "@/components/participant/submissions/SubmitProjectModal";
import { getMyRegistrations, getMyTeams } from "@/lib/participant/api";
import { Registration, Team } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

export default function MyOpportunitiesPage() {
  const [registrations, setRegistrations] = React.useState<Registration[]>([]);
  const [teams, setTeams] = React.useState<Team[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Submit Modal
  const [submitOpId, setSubmitOpId] = React.useState<string | undefined>(undefined);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [regs, tms] = await Promise.all([getMyRegistrations(), getMyTeams()]);
      setRegistrations(regs);
      setTeams(tms);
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

  const handleOpenSubmit = (opId: string) => {
    setSubmitOpId(opId);
    setIsSubmitModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Opportunities
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your registered hackathons, monitor milestone round progressions, and submit deliverables.
          </p>
        </div>
        <Button asChild size="sm" className="bg-blue-600 hover:bg-blue-700 font-semibold self-start sm:self-auto shadow-2xs">
          <Link href="/participant/explore">Browse More Hackathons</Link>
        </Button>
      </div>

      {/* Registrations List */}
      {registrations.length > 0 ? (
        <div className="space-y-5">
          {registrations.map((reg) => {
            const op = reg.opportunity;
            if (!op) return null;
            const team = teams.find((t) => t.opportunityId === op.id);
            const deadline = getDeadlineInfo(op.registrationDeadline);

            return (
              <div
                key={reg.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs hover:border-slate-300 transition-all space-y-5"
              >
                {/* Header row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                      <Trophy className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/participant/opportunities/${op.id}`}
                          className="text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors"
                        >
                          {op.title}
                        </Link>
                        <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                          {reg.status === "registered" ? "Confirmed" : reg.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 font-medium">
                        by {op.organizer} · {op.mode} ({op.location})
                      </p>
                    </div>
                  </div>

                  {/* Pass & Team chips */}
                  <div className="flex flex-wrap items-center gap-3 text-xs self-start md:self-auto">
                    {reg.passId && (
                      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg">
                        <ClipboardCheck className="h-3.5 w-3.5 text-slate-500" />
                        <span className="text-slate-500 font-medium">Pass:</span>
                        <span className="font-mono font-bold text-slate-800">
                          {reg.passId}
                        </span>
                      </div>
                    )}

                    {team && (
                      <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-2.5 py-1.5 rounded-lg text-blue-700 font-semibold">
                        <Users className="h-3.5 w-3.5" />
                        <span>Team {team.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Round Progress Tracker */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 uppercase tracking-wider">
                      Evaluation Rounds &amp; Milestones
                    </span>
                    <span className="text-slate-500">
                      Current: Round {reg.currentRound + 1} of {op.rounds.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {op.rounds.map((round, rIdx) => {
                      const isCompleted = rIdx < reg.currentRound;
                      const isActive = rIdx === reg.currentRound;
                      const isUpcoming = rIdx > reg.currentRound;

                      return (
                        <div
                          key={rIdx}
                          className={`rounded-xl p-3.5 border transition-all ${
                            isActive
                              ? "bg-blue-50/70 border-blue-300 ring-2 ring-blue-500/10"
                              : isCompleted
                              ? "bg-emerald-50/40 border-emerald-200 text-slate-700"
                              : "bg-slate-50/50 border-slate-200 text-slate-400"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className={`text-[11px] font-bold uppercase tracking-wider ${
                                isActive
                                  ? "text-blue-700"
                                  : isCompleted
                                  ? "text-emerald-700"
                                  : "text-slate-400"
                              }`}
                            >
                              Round {rIdx + 1}
                            </span>
                            {isCompleted ? (
                              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.2 rounded-full">
                                <CheckCircle2 className="h-3 w-3" /> Completed
                              </span>
                            ) : isActive ? (
                              <span className="flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-100/80 px-2 py-0.2 rounded-full animate-pulse">
                                <CircleDot className="h-3 w-3" /> In Progress
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">
                                Upcoming
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {round.name}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                            {round.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Registered on {formatDate(reg.registeredAt)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="text-xs font-semibold border-slate-200 hover:bg-slate-50"
                    >
                      <Link href={`/participant/opportunities/${op.id}`}>
                        View Details
                        <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => handleOpenSubmit(op.id)}
                      className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 shadow-2xs gap-1.5"
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      Submit Deliverable
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4 ring-8 ring-blue-50/50">
            <Trophy className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            No Opportunities Registered
          </h3>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            You haven&apos;t registered for any competitions yet. Discover live national hackathons and showcase your skills!
          </p>
          <Button asChild className="font-semibold bg-blue-600 hover:bg-blue-700">
            <Link href="/participant/explore">Explore Active Hackathons</Link>
          </Button>
        </div>
      )}

      {/* Submit Project Deliverable Modal */}
      <SubmitProjectModal
        registrations={registrations}
        preselectedOpportunityId={submitOpId}
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

