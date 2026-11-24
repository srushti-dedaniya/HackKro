"use client";

import Link from "next/link";
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Opportunity } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

interface OpportunityCardProps {
  opportunity: Opportunity;
  isRegistered?: boolean;
  onRegisterClick?: (opportunity: Opportunity) => void;
}

export function OpportunityCard({
  opportunity,
  isRegistered = false,
  onRegisterClick,
}: OpportunityCardProps) {
  const deadline = getDeadlineInfo(opportunity.registrationDeadline);

  const bannerGradients = {
    blue: "from-blue-600 to-indigo-600",
    indigo: "from-indigo-600 to-purple-600",
    emerald: "from-emerald-600 to-teal-600",
    amber: "from-amber-500 to-orange-600",
  }[opportunity.banner || "blue"];

  return (
    <div className="card-hover flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
      <div>
        {/* Banner header strip */}
        <div className={`h-3 w-full bg-gradient-to-r ${bannerGradients}`} />

        <div className="p-5 sm:p-6 space-y-3.5">
          {/* Top Category & Status row */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
              {opportunity.category}
            </span>
            <div className="flex items-center gap-1.5">
              {isRegistered && (
                <Badge variant="success" className="text-[11px] font-semibold py-0.5">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Registered
                </Badge>
              )}
              <Badge
                variant="outline"
                className={`text-[11px] font-semibold py-0.5 capitalize ${
                  opportunity.status === "open"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : opportunity.status === "closing-soon"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {opportunity.status.replace("-", " ")}
              </Badge>
            </div>
          </div>

          {/* Title and Organizer */}
          <div>
            <Link
              href={`/participant/opportunities/${opportunity.id}`}
              className="text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
            >
              {opportunity.title}
            </Link>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Organized by {opportunity.organizer}
            </p>
          </div>

          {/* Description */}
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {opportunity.description}
          </p>

          {/* Key metadata chips */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="font-bold text-slate-900 truncate">
                {opportunity.prize}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
              <span className="truncate">
                {opportunity.teamSize
                  ? `${opportunity.teamSize.min}–${opportunity.teamSize.max} Members`
                  : "Solo Only"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {opportunity.mode} ({opportunity.location})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span
                className={`truncate ${
                  deadline.tone === "urgent"
                    ? "text-red-600 font-semibold"
                    : deadline.tone === "soon"
                    ? "text-amber-700 font-medium"
                    : "text-slate-600"
                }`}
              >
                {deadline.text}
              </span>
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {opportunity.tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Card Actions Footer */}
      <div className="border-t border-slate-100 bg-slate-50/50 p-4 flex items-center justify-between gap-3">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="text-xs font-semibold bg-white border-slate-200 hover:bg-slate-50"
        >
          <Link href={`/participant/opportunities/${opportunity.id}`}>
            View Details
          </Link>
        </Button>

        {isRegistered ? (
          <Button
            asChild
            size="sm"
            variant="secondary"
            className="text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
          >
            <Link href="/participant/my-opportunities">
              My Registrations
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => onRegisterClick?.(opportunity)}
            disabled={opportunity.status === "closed"}
            className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 shadow-2xs"
          >
            {opportunity.status === "closed" ? "Closed" : "Register Now"}
          </Button>
        )}
      </div>
    </div>
  );
}

