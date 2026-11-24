"use client";

import { Trophy, Clock, Award, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Registration, ParticipantProfile } from "@/types/participant";

interface StatsCardsProps {
  registrations: Registration[];
  profile: ParticipantProfile;
}

export function StatsCards({ registrations, profile }: StatsCardsProps) {
  const ongoingOrUpcoming = registrations.filter((r) => {
    const op = r.opportunity;
    if (!op) return false;
    const now = new Date().getTime();
    const end = new Date(op.endDate).getTime();
    return op.status === "ongoing" || end >= now;
  }).length;

  const certificatesCount = profile.certificates?.length || 0;
  const badgesCount = profile.badges?.length || 0;

  const stats = [
    {
      label: "Competitions Registered",
      value: registrations.length,
      description: "National Hackathons",
      icon: Trophy,
      iconColor: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Ongoing / Upcoming",
      value: ongoingOrUpcoming,
      description: "Active Milestones",
      icon: Clock,
      iconColor: "text-amber-600 bg-amber-50 border-amber-100",
    },
    {
      label: "Certificates Earned",
      value: certificatesCount,
      description: "Verified Credentials",
      icon: Award,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
    {
      label: "HackKro Points",
      value: profile.points,
      description: `${badgesCount} ${badgesCount === 1 ? "Badge" : "Badges"} Awarded`,
      icon: Sparkles,
      iconColor: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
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
  );
}

