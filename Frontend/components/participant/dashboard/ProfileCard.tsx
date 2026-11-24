"use client";

import Link from "next/link";
import {
  GraduationCap,
  Zap,
  Mail,
  Phone,
  Building,
  Target,
  Edit3,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ParticipantProfile } from "@/types/participant";
import { calculateProfileStrength, CONFIG } from "@/lib/participant/api";
import { getInitials } from "@/lib/participant/utils";

interface ProfileCardProps {
  profile: ParticipantProfile;
}

export function ProfileCard({ profile }: ProfileCardProps) {
  const strength = calculateProfileStrength(profile);

  return (
    <div className="relative rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:border-slate-300 transition-all">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left Side: Avatar & Details */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1 min-w-0">
          {/* Avatar with gradient and subtle status indicator */}
          <div className="relative shrink-0">
            <div className="flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 via-blue-700 to-indigo-600 text-white font-extrabold text-2xl sm:text-3xl shadow-sm ring-4 ring-blue-50">
              {getInitials(profile.fullName)}
            </div>
            <Link
              href="/participant/profile"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 text-blue-600 shadow-xs hover:bg-blue-50 transition-colors"
              title="Edit Profile"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Details Column */}
          <div className="flex-1 min-w-0 space-y-2">
            {/* Name and Badges Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {profile.fullName}
              </h1>
              <Badge variant="muted" className="bg-slate-100 text-slate-700 font-medium py-0.5">
                <GraduationCap className="h-3.5 w-3.5 text-slate-600" />
                Student Hacker
              </Badge>
              <Badge variant="points" className="py-0.5">
                <Zap className="h-3.5 w-3.5 text-amber-600 fill-amber-500" />
                {profile.points} Pts
              </Badge>
            </div>

            {/* Email & Phone */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm text-slate-600">
              <div className="flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile.email}</span>
              </div>
              {profile.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{profile.phone}</span>
                </div>
              )}
            </div>

            {/* College & Course */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm text-slate-600">
              {profile.college && (
                <div className="flex items-center gap-1.5 truncate">
                  <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-800 truncate">
                    {profile.college}
                  </span>
                </div>
              )}
              {(profile.course || profile.year) && (
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    {[profile.course, profile.year].filter(Boolean).join(" · ")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Profile Strength Box */}
        <div className="w-full lg:w-80 shrink-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Target className="h-4 w-4 text-blue-600" />
              <span>Profile Strength</span>
            </div>
            <span className="text-sm font-extrabold text-blue-600">
              {strength.percent}%
            </span>
          </div>

          <Progress value={strength.percent} className="h-2 mb-2" />

          <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
            {strength.percent < 100
              ? `Complete ${strength.missing.slice(0, 2).join(", ")} to unlock instant 1-click registrations.`
              : "Your profile is 100% complete! Ready for 1-click registrations."}
          </p>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full text-xs font-semibold bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-colors shadow-2xs"
          >
            <Link href="/participant/profile" className="flex items-center justify-center gap-1.5">
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile & Resume
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

