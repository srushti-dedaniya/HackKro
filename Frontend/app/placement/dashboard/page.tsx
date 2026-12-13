"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  Briefcase,
  FileSpreadsheet,
  Award,
  Calendar,
  ArrowRight,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  Building2,
  Clock,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPlacementDashboard } from "@/lib/placement/api";
import { getMe } from "@/lib/participant/api";
import { PlacementDashboardData, ApplicationStatus, DriveStatus } from "@/types/placement";
import { ParticipantProfile } from "@/types/participant";
import { formatDate, getDeadlineInfo } from "@/lib/participant/utils";

function getDriveBadgeVariant(status: DriveStatus) {
  if (status === "Active") return "success";
  if (status === "Upcoming") return "info";
  return "muted";
}

function getAppBadgeVariant(status: ApplicationStatus) {
  switch (status) {
    case "Selected":
      return "success";
    case "Interview":
    case "Shortlisted":
      return "info";
    case "Rejected":
      return "destructive";
    default:
      return "muted";
  }
}

export default function PlacementDashboardPage() {
  const [officer, setOfficer] = React.useState<ParticipantProfile | null>(null);
  const [data, setData] = React.useState<PlacementDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadDashboard = React.useCallback(async () => {
    setError("");
    try {
      const [meData, dashData] = await Promise.all([getMe(), getPlacementDashboard()]);
      setOfficer(meData);
      setData(dashData);
    } catch (err: any) {
      setError(err?.message || "Failed to load placement dashboard data.");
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
          <p className="text-sm font-medium">Loading Placement Cell Workspace...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-8 text-center border-red-200 bg-red-50/50">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Unable to load Placement Dashboard</h2>
          <p className="text-sm text-slate-600 mt-1 mb-4">{error}</p>
          <Button onClick={loadDashboard} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const { stats, recentDrives, upcomingDeadlines, recentActivities } = data;

  const statCards = [
    {
      label: "Total Students",
      value: stats.totalStudents,
      description: "Registered College Candidates",
      icon: Users,
      iconColor: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Active Placement Drives",
      value: stats.activeDrives,
      description: "Currently Recruiting",
      icon: Briefcase,
      iconColor: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
    {
      label: "Total Applications",
      value: stats.totalApplications,
      description: "Across Campus Drives",
      icon: FileSpreadsheet,
      iconColor: "text-amber-600 bg-amber-50 border-amber-100",
    },
    {
      label: "Placed Students",
      value: stats.placedStudents,
      description:
        stats.totalStudents > 0
          ? `${Math.round((stats.placedStudents / stats.totalStudents) * 100)}% Placement Rate`
          : "0% Placement Rate",
      icon: Award,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact Welcome Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {officer?.fullName || "Placement Officer"}
            </h1>
            <Badge variant="success" className="py-0.5">
              <Building2 className="h-3.5 w-3.5" />
              Placement Cell
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {[officer?.designation, officer?.organization].filter(Boolean).join(" · ") ||
              "Manage campus placement drives, student applications, candidate discovery, and reports."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button asChild variant="outline" size="sm">
            <Link href="/placement/students">Discover Candidates</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/placement/drives" className="flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Manage Drives
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, idx) => {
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

      {/* Quick Action Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link
          href="/placement/drives"
          className="rounded-xl border border-slate-200/90 bg-white p-4 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between"
        >
          <span className="text-xs sm:text-sm font-bold text-slate-800">Create / Edit Drives</span>
          <ArrowRight className="h-4 w-4 text-blue-600 shrink-0" />
        </Link>
        <Link
          href="/placement/applications"
          className="rounded-xl border border-slate-200/90 bg-white p-4 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between"
        >
          <span className="text-xs sm:text-sm font-bold text-slate-800">Track Applications</span>
          <ArrowRight className="h-4 w-4 text-blue-600 shrink-0" />
        </Link>
        <Link
          href="/placement/students"
          className="rounded-xl border border-slate-200/90 bg-white p-4 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between"
        >
          <span className="text-xs sm:text-sm font-bold text-slate-800">Filter Candidates</span>
          <ArrowRight className="h-4 w-4 text-blue-600 shrink-0" />
        </Link>
        <Link
          href="/placement/reports"
          className="rounded-xl border border-slate-200/90 bg-white p-4 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between"
        >
          <span className="text-xs sm:text-sm font-bold text-slate-800">Placement Reports & CSV</span>
          <ArrowRight className="h-4 w-4 text-blue-600 shrink-0" />
        </Link>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Recent Drives & Recent Activities */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recently Created Placement Drives */}
          <Card className="p-5 sm:p-6 border-slate-200/90">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Recently Created Placement Drives
                </h2>
                <p className="text-xs text-slate-500">
                  Latest campus recruitment opportunities
                </p>
              </div>
              <Link
                href="/placement/drives"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                All Drives
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentDrives.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <Briefcase className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Placement Drives Yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Create your first campus placement drive to begin tracking applications.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentDrives.map((drive) => (
                  <div
                    key={drive.id}
                    className="rounded-xl border border-slate-200/90 p-4 hover:border-blue-200 hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {drive.companyName} — {drive.jobTitle}
                        </h3>
                        <Badge variant={getDriveBadgeVariant(drive.status)}>
                          {drive.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{drive.packageCtc}</span>
                        <span>·</span>
                        <span>{drive.jobLocation}</span>
                        <span>·</span>
                        <span>Min CGPA: {drive.minCgpa}</span>
                        <span>·</span>
                        <span>{drive.vacancies} Vacancies</span>
                      </div>
                    </div>

                    <Button asChild variant="outline" size="sm" className="shrink-0">
                      <Link href={`/placement/applications?driveId=${drive.id}`}>
                        View Applicants
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Placement Activities */}
          <Card className="p-5 sm:p-6 border-slate-200/90">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Recent Placement Activities
                </h2>
                <p className="text-xs text-slate-500">
                  Latest student applications and selection status updates
                </p>
              </div>
              <Link
                href="/placement/applications"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                All Applications
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No recent application activities found.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {act.studentName}{" "}
                        <span className="font-normal text-slate-500">for</span>{" "}
                        <span className="text-blue-700">{act.companyName}</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {act.jobTitle} · Updated {formatDate(act.updatedAt)}
                      </p>
                    </div>
                    <Badge variant={getAppBadgeVariant(act.status)} className="w-fit shrink-0">
                      {act.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (1/3): Upcoming Deadlines */}
        <div className="space-y-6">
          <Card className="p-5 border-slate-200/90">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-600" />
                Upcoming Placement Deadlines
              </h2>
              <Link href="/placement/drives" className="text-xs font-semibold text-blue-600 hover:underline">
                View All
              </Link>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No upcoming placement drive deadlines.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((d) => {
                  const dl = getDeadlineInfo(d.applicationDeadline);
                  return (
                    <div
                      key={d.id}
                      className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {d.companyName}
                        </p>
                        <Badge variant={getDriveBadgeVariant(d.status)} className="text-[10px]">
                          {d.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate">{d.jobTitle}</p>
                      <div className="flex items-center justify-between pt-1 text-[11px]">
                        <span className="font-semibold text-amber-700 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {dl.text}
                        </span>
                        <span className="text-slate-500">{formatDate(d.applicationDeadline)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
