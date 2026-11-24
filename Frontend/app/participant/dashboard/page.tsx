"use client";

import * as React from "react";
import { ProfileCard } from "@/components/participant/dashboard/ProfileCard";
import { StatsCards } from "@/components/participant/dashboard/StatsCards";
import { DashboardTabs } from "@/components/participant/dashboard/DashboardTabs";
import {
  getProfile,
  getMyRegistrations,
  getMyTeams,
} from "@/lib/participant/api";
import { ParticipantProfile, Registration, Team } from "@/types/participant";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
  const [profile, setProfile] = React.useState<ParticipantProfile | null>(null);
  const [registrations, setRegistrations] = React.useState<Registration[]>([]);
  const [teams, setTeams] = React.useState<Team[]>([]);
  const [loading, setLoading] = React.useState(true);

  const fetchData = React.useCallback(async () => {
    try {
      const [profData, regData, teamsData] = await Promise.all([
        getProfile(),
        getMyRegistrations(),
        getMyTeams(),
      ]);
      setProfile(profData);
      setRegistrations(regData);
      setTeams(teamsData);
    } catch (e) {
      console.error("Dashboard fetch error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();

    const handleStorage = () => {
      fetchData();
    };
    window.addEventListener("hk_storage_update", handleStorage);
    return () => window.removeEventListener("hk_storage_update", handleStorage);
  }, [fetchData]);

  if (loading || !profile) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium">Loading participant dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Section A: Participant Profile Card */}
      <ProfileCard profile={profile} />

      {/* Section B: Statistics Cards */}
      <StatsCards registrations={registrations} profile={profile} />

      {/* Sections C, D & E: Dashboard Tabs, Filters & Competitions/Certificates/Profile */}
      <DashboardTabs
        registrations={registrations}
        teams={teams}
        profile={profile}
        onRefreshData={fetchData}
      />
    </div>
  );
}

