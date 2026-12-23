"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  User,
  GraduationCap,
  Building,
  Mail,
  Phone,
  FileText,
  Github,
  Linkedin,
  Globe,
  Plus,
  X,
  Target,
  Save,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getProfile, updateProfile, calculateProfileStrength } from "@/lib/participant/api";
import { profileSchema, ProfileFormValues } from "@/lib/participant/validations";
import { ParticipantProfile } from "@/types/participant";
import { getInitials } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function ProfilePage() {
  const [profile, setProfile] = React.useState<ParticipantProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [skills, setSkills] = React.useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = React.useState("");
  const [emailPrefs, setEmailPrefs] = React.useState({
    sessions: true,
    assignments: true,
    teamUpdates: true,
    announcements: true,
    feedback: true,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  const loadData = React.useCallback(async () => {
    try {
      const data = await getProfile();
      setProfile(data);
      setSkills(data.skills || []);
      if (data.emailPreferences) {
        setEmailPrefs({
          sessions: data.emailPreferences.sessions ?? true,
          assignments: data.emailPreferences.assignments ?? true,
          teamUpdates: data.emailPreferences.teamUpdates ?? true,
          announcements: data.emailPreferences.announcements ?? true,
          feedback: data.emailPreferences.feedback ?? true,
        });
      }
      reset({
        fullName: data.fullName,
        email: data.email,
        phone: data.phone || "",
        college: data.college || "",
        course: data.course || "",
        year: data.year || "",
        bio: data.bio || "",
        skills: data.skills || [],
        resumeUrl: data.resumeUrl || "",
        github: data.links?.github || "",
        linkedin: data.links?.linkedin || "",
        portfolio: data.links?.portfolio || "",
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [reset]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddSkill = () => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.info("Skill already exists in your list");
      return;
    }
    setSkills([...skills, trimmed]);
    setNewSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const onSubmit = async (values: ProfileFormValues) => {
    setIsSaving(true);
    try {
      const updated = await updateProfile({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        college: values.college,
        course: values.course,
        year: values.year,
        bio: values.bio,
        skills,
        resumeUrl: values.resumeUrl,
        links: {
          github: values.github,
          linkedin: values.linkedin,
          portfolio: values.portfolio,
        },
        emailPreferences: emailPrefs,
      });

      setProfile(updated);
      toast.success("Profile & Resume credentials updated successfully!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-sm font-semibold text-slate-500 animate-pulse">
          Loading participant profile...
        </div>
      </div>
    );
  }

  const strength = calculateProfileStrength({
    ...profile,
    skills,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Profile &amp; Resume
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Keep your academic profile and developer credentials updated for 1-click hackathon registrations.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span className="text-xs font-bold text-slate-800">{profile.points} HackKro Points</span>
        </div>
      </div>

      {/* Profile Strength Header Strip */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Target className="h-4 w-4 text-blue-600" />
            <span>Profile Completion Strength</span>
          </div>
          <span className="text-sm font-extrabold text-blue-600">
            {strength.percent}% Complete
          </span>
        </div>

        <Progress value={strength.percent} className="h-2.5" />

        {strength.missing.length > 0 ? (
          <p className="text-xs text-slate-500">
            Recommended to add:{" "}
            <span className="font-semibold text-slate-700">
              {strength.missing.join(", ")}
            </span>
          </p>
        ) : (
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> Your student hacker profile is 100% complete!
          </p>
        )}
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Personal Information */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <Avatar className="h-12 w-12 rounded-xl">
              <AvatarFallback className="rounded-xl text-base bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                {getInitials(profile.fullName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-base font-bold text-slate-900">Personal Details</h3>
              <p className="text-xs text-slate-500">
                Primary contact details used for certificates and passes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <Input
                {...register("fullName")}
                placeholder="e.g. Aarav Sharma"
                className="h-10 text-sm"
              />
              {errors.fullName && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <Input
                {...register("email")}
                type="email"
                placeholder="name@college.edu"
                className="h-10 text-sm"
              />
              {errors.email && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <Input
                {...register("phone")}
                placeholder="+91 98765 43210"
                className="h-10 text-sm"
              />
              {errors.phone && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Bio / Hacker Summary
              </label>
              <textarea
                {...register("bio")}
                rows={3}
                placeholder="Brief summary of your interests, hackathons participated in, or projects built..."
                className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-xs sm:text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              />
              {errors.bio && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.bio.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: College & Academic Details */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              College &amp; Education
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-3">
              <label className="text-xs font-semibold text-slate-700">
                College / University Name
              </label>
              <Input
                {...register("college")}
                placeholder="e.g. Netaji Subhas Institute of Technology"
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Course / Degree
              </label>
              <Input
                {...register("course")}
                placeholder="e.g. B.Tech Computer Science"
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Graduation Year / Class
              </label>
              <Input
                {...register("year")}
                placeholder="e.g. 3rd Year (Class of 2026)"
                className="h-10 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Skills Tag Input */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Skills &amp; Technologies
              </h3>
              <p className="text-xs text-slate-500">
                Add programming languages, frameworks, and domains you excel at.
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600">
              {skills.length} skills listed
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Type a skill (e.g. Next.js, Python, Docker, Flutter)..."
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                className="h-10 text-sm max-w-md"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddSkill}
                className="h-10 px-4 font-semibold text-xs border-slate-200"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Skill
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-800"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-red-600 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Section 4: Social Links & Resume */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Globe className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              Profiles &amp; Resume URL
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Github className="h-3.5 w-3.5" /> GitHub Profile URL
              </label>
              <Input
                {...register("github")}
                placeholder="https://github.com/username"
                className="h-10 text-sm font-mono"
              />
              {errors.github && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.github.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Linkedin className="h-3.5 w-3.5 text-blue-600" /> LinkedIn Profile URL
              </label>
              <Input
                {...register("linkedin")}
                placeholder="https://linkedin.com/in/username"
                className="h-10 text-sm font-mono"
              />
              {errors.linkedin && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.linkedin.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-emerald-600" /> Portfolio Website
              </label>
              <Input
                {...register("portfolio")}
                placeholder="https://aarav.dev"
                className="h-10 text-sm font-mono"
              />
              {errors.portfolio && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.portfolio.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-amber-600" /> Resume / CV Link (Drive, PDF)
              </label>
              <Input
                {...register("resumeUrl")}
                placeholder="https://drive.google.com/file/..."
                className="h-10 text-sm font-mono"
              />
              {errors.resumeUrl && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.resumeUrl.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 5: Email Notification Preferences */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Mail className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Email Notification Preferences
              </h3>
              <p className="text-xs text-slate-500">
                Choose which HackKro events trigger transactional email notifications.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                key: "sessions" as const,
                label: "Mentoring Sessions & Schedule Changes",
                desc: "New sessions, reschedules, reminders, and cancellations.",
              },
              {
                key: "assignments" as const,
                label: "Assignments & Deadlines",
                desc: "New tasks, milestone deadlines, updates, and reassignments.",
              },
              {
                key: "teamUpdates" as const,
                label: "Team & Mentor Assignments",
                desc: "Mentor pairing and team membership updates.",
              },
              {
                key: "feedback" as const,
                label: "Mentor & Jury Feedback",
                desc: "Remarks, ratings, and evaluation updates.",
              },
              {
                key: "announcements" as const,
                label: "Platform Announcements",
                desc: "Important event notices published by HackKro Admin.",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={emailPrefs[item.key]}
                  onChange={(e) =>
                    setEmailPrefs((prev) => ({
                      ...prev,
                      [item.key]: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <p className="font-semibold text-slate-900">{item.label}</p>
                  <p className="text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Save Changes Floating Action Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="submit"
            disabled={isSaving}
            className="h-11 px-6 font-bold bg-blue-600 hover:bg-blue-700 shadow-sm gap-2"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Saving Credentials..." : "Save Profile Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

