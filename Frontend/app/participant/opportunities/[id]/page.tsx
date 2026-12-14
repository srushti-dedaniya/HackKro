"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  CheckCircle2,
  ChevronLeft,
  Share2,
  FileText,
  Gift,
  Building,
  AlertCircle,
  ClipboardCopy,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RegistrationModal } from "@/components/participant/opportunities/RegistrationModal";
import {
  getOpportunityById,
  getMyRegistrations,
  getMyTeams,
} from "@/lib/participant/api";
import { Opportunity, Registration, Team } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function OpportunityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [opportunity, setOpportunity] = React.useState<Opportunity | null>(null);
  const [registration, setRegistration] = React.useState<Registration | null>(null);
  const [team, setTeam] = React.useState<Team | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"overview" | "rounds" | "prizes" | "rules">("overview");

  const loadData = React.useCallback(async () => {
    if (!id) return;
    try {
      const [op, regs, teams] = await Promise.all([
        getOpportunityById(id),
        getMyRegistrations(),
        getMyTeams(),
      ]);

      setOpportunity(op);
      const userReg = regs.find((r) => r.opportunityId === id);
      setRegistration(userReg || null);

      if (userReg) {
        const userTeam = teams.find((t) => t.opportunityId === id);
        setTeam(userTeam || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    loadData();
    const handleStorage = () => loadData();
    window.addEventListener("hk_storage_update", handleStorage);
    return () => window.removeEventListener("hk_storage_update", handleStorage);
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-sm font-semibold text-slate-500 animate-pulse">
          Loading competition specifications...
        </div>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <AlertCircle className="h-12 w-12 text-slate-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900 mb-1">Competition Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">
          The opportunity you are looking for does not exist or has been removed.
        </p>
        <Button asChild>
          <Link href="/participant/explore">Back to Catalog</Link>
        </Button>
      </div>
    );
  }

  const deadline = getDeadlineInfo(opportunity.registrationDeadline);

  const bannerGradients = {
    blue: "from-blue-600 via-blue-700 to-indigo-700",
    indigo: "from-indigo-600 via-purple-700 to-slate-900",
    emerald: "from-emerald-600 via-teal-700 to-slate-900",
    amber: "from-amber-600 via-orange-600 to-slate-900",
  }[opportunity.banner || "blue"];

  const copyShareLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Competition link copied to clipboard!");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/participant/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back to Explore Opportunities</span>
        </Link>
        <button
          onClick={copyShareLink}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
      </div>

      {/* Header Banner Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
        <div className={`p-6 sm:p-8 bg-gradient-to-r ${bannerGradients} text-white`}>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white">
              {opportunity.category}
            </span>
            <span className="text-xs font-medium bg-black/20 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white/90">
              {opportunity.mode} ({opportunity.location})
            </span>
            {registration && (
              <span className="text-xs font-bold bg-emerald-500/90 text-white px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Registered
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
            {opportunity.title}
          </h1>

          <p className="text-sm sm:text-base text-blue-100 max-w-3xl leading-relaxed">
            Organized by {opportunity.organizer}
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            {opportunity.tags.map((t, idx) => (
              <span
                key={idx}
                className="text-xs font-medium bg-white/10 text-white px-2.5 py-1 rounded-md"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Highlight Metadata Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-100 border-t border-slate-100 bg-slate-50/60 text-xs">
          <div className="p-4 space-y-1">
            <p className="text-slate-400 font-semibold uppercase tracking-wider">Total Prize Pool</p>
            <p className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-500" />
              {opportunity.prize}
            </p>
          </div>

          <div className="p-4 space-y-1">
            <p className="text-slate-400 font-semibold uppercase tracking-wider">Team Capacity</p>
            <p className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-indigo-500" />
              {opportunity.teamSize
                ? `${opportunity.teamSize.min}–${opportunity.teamSize.max} Members`
                : "Solo Participation"}
            </p>
          </div>

          <div className="p-4 space-y-1">
            <p className="text-slate-400 font-semibold uppercase tracking-wider">Registration Deadline</p>
            <p
              className={`text-base font-extrabold flex items-center gap-1.5 ${
                deadline.tone === "urgent" ? "text-red-600" : "text-slate-900"
              }`}
            >
              <Clock className="h-4 w-4" />
              {deadline.text}
            </p>
          </div>

          <div className="p-4 space-y-1">
            <p className="text-slate-400 font-semibold uppercase tracking-wider">Event Timeline</p>
            <p className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-blue-500" />
              {formatDate(opportunity.startDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Details on Left, Sticky Action Card on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Tabs & Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-200 pb-1 overflow-x-auto">
            {[
              { key: "overview", label: "Overview & Eligibility" },
              { key: "rounds", label: "Rounds & Timeline" },
              { key: "prizes", label: "Prizes & Rewards" },
              { key: "rules", label: "Instructions" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key as any)}
                className={`whitespace-nowrap shrink-0 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all border-b-2 -mb-1 ${
                  activeTab === t.key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab: Overview */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
                <h3 className="text-base font-bold text-slate-900">About the Competition</h3>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {opportunity.description}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
                <h3 className="text-base font-bold text-slate-900">Eligibility Criteria</h3>
                <ul className="space-y-2">
                  {opportunity.eligibility.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Tab: Rounds & Timeline */}
          {activeTab === "rounds" && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <h3 className="text-base font-bold text-slate-900">Competition Rounds &amp; Milestones</h3>
              <div className="space-y-4">
                {opportunity.rounds.map((round, idx) => (
                  <div
                    key={idx}
                    className="relative pl-6 pb-4 border-l-2 border-blue-200 last:border-transparent last:pb-0"
                  >
                    <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-blue-600 ring-4 ring-blue-50" />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                          Round {idx + 1}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs font-semibold text-slate-500">
                          {formatDate(round.date)}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{round.name}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {round.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab: Prizes */}
          {activeTab === "prizes" && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <h3 className="text-base font-bold text-slate-900">Prizes &amp; Rewards</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {opportunity.prizes.map((prize, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-lg border border-slate-100 bg-amber-50/30 p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{prize.position}</h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">{prize.reward}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab: Instructions */}
          {activeTab === "rules" && (
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
              <h3 className="text-base font-bold text-slate-900">Important Guidelines</h3>
              <ul className="space-y-2">
                {opportunity.instructions.map((inst, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Registration & Pass Card */}
        <div className="space-y-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Registration Status</h3>

            {registration ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>You are registered!</span>
                  </div>
                  <div className="text-xs text-emerald-900 space-y-1">
                    <p>
                      Official Pass ID:{" "}
                      <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">
                        {registration.passId}
                      </span>
                    </p>
                    {team && (
                      <p className="pt-1">
                        Team: <span className="font-semibold">{team.name}</span> (Code: {team.code})
                      </p>
                    )}
                  </div>
                </div>

                <Button asChild className="w-full bg-blue-600 hover:bg-blue-700 font-semibold">
                  <Link href="/participant/my-opportunities">
                    View in My Opportunities
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Join hundreds of top students. Registration is completely free for verified college students.
                </p>

                <div className="rounded-lg bg-slate-50 p-3 space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between font-semibold">
                    <span>Deadline:</span>
                    <span className="text-slate-900">{formatDate(opportunity.registrationDeadline)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="capitalize text-emerald-600 font-bold">{opportunity.status}</span>
                  </div>
                </div>

                <Button
                  onClick={() => setIsModalOpen(true)}
                  disabled={opportunity.status === "closed"}
                  className="w-full h-11 text-sm font-bold bg-blue-600 hover:bg-blue-700 shadow-sm"
                >
                  {opportunity.status === "closed" ? "Registrations Closed" : "Register Now (Free)"}
                </Button>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 text-center">
              Verified by HackKro Student Accreditation
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      <RegistrationModal
        opportunity={opportunity}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

