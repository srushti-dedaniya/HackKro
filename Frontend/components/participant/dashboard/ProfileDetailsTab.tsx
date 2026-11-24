"use client";

import Link from "next/link";
import {
  User,
  Edit3,
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  Globe,
  Sparkles,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ParticipantProfile } from "@/types/participant";

interface ProfileDetailsTabProps {
  profile: ParticipantProfile;
}

export function ProfileDetailsTab({ profile }: ProfileDetailsTabProps) {
  const details = [
    { label: "Full Name", value: profile.fullName },
    { label: "Email Address", value: profile.email },
    { label: "Phone Number", value: profile.phone || "Not provided" },
    { label: "College / University", value: profile.college || "Not provided" },
    { label: "Degree & Course", value: profile.course || "Not provided" },
    { label: "Graduation Year", value: profile.year || "Not provided" },
    { label: "HackKro Points", value: `${profile.points} Pts` },
    {
      label: "Earned Badges",
      value: profile.badges?.length ? profile.badges.join(" · ") : "None yet",
    },
    {
      label: "Resume Status",
      value: profile.resumeUrl ? "Uploaded & Verified" : "Not uploaded yet",
      isResume: true,
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-6">
      {/* Header with edit button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Profile Details &amp; Resume
            </h3>
            <p className="text-xs text-slate-500">
              Your registered student profile and contact credentials.
            </p>
          </div>
        </div>
        <Button asChild size="sm" className="font-semibold bg-blue-600 hover:bg-blue-700 shadow-2xs">
          <Link href="/participant/profile" className="flex items-center gap-1.5">
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile &amp; Resume
          </Link>
        </Button>
      </div>

      {/* Grid of Key-Value fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {details.map((item, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-slate-100 bg-slate-50/60 p-3.5"
          >
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              {item.label}
            </p>
            <p className="text-sm font-semibold text-slate-800 break-words">
              {item.value}
            </p>
            {item.isResume && profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-semibold mt-1"
              >
                <FileText className="h-3 w-3" /> View Resume
              </a>
            )}
          </div>
        ))}
      </div>

      {/* Skills Section */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Technical Skills &amp; Domains
          </p>
          <span className="text-xs text-slate-400 font-medium">
            {profile.skills?.length || 0} skills added
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile.skills && profile.skills.length > 0 ? (
            profile.skills.map((skill, index) => (
              <Badge
                key={index}
                variant="outline"
                className="bg-slate-50 text-slate-700 font-medium border-slate-200 px-3 py-1 text-xs"
              >
                {skill}
              </Badge>
            ))
          ) : (
            <p className="text-xs text-slate-400">No skills added yet.</p>
          )}
        </div>
      </div>

      {/* Social / Portfolio Links */}
      <div className="space-y-2 pt-2">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Links &amp; Profiles
        </p>
        <div className="flex flex-wrap gap-3">
          {profile.links?.github && (
            <a
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Github className="h-3.5 w-3.5" /> GitHub
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
          )}
          {profile.links?.linkedin && (
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Linkedin className="h-3.5 w-3.5 text-blue-600" /> LinkedIn
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
          )}
          {profile.links?.portfolio && (
            <a
              href={profile.links.portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" /> Portfolio
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
          )}
          {!profile.links?.github && !profile.links?.linkedin && !profile.links?.portfolio && (
            <p className="text-xs text-slate-400">No profile links provided.</p>
          )}
        </div>
      </div>
    </div>
  );
}

