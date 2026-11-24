"use client";

import * as React from "react";
import { Trophy, Award, User } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CompetitionsTab } from "./CompetitionsTab";
import { CertificatesTab } from "./CertificatesTab";
import { ProfileDetailsTab } from "./ProfileDetailsTab";
import { Registration, Team, ParticipantProfile } from "@/types/participant";
import { toast } from "sonner";

interface DashboardTabsProps {
  registrations: Registration[];
  teams: Team[];
  profile: ParticipantProfile;
  onRefreshData: () => Promise<void>;
}

export function DashboardTabs({
  registrations,
  teams,
  profile,
  onRefreshData,
}: DashboardTabsProps) {
  const [activeTab, setActiveTab] = React.useState("competitions");
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshData();
      toast.success("Dashboard refreshed with latest data");
    } catch {
      toast.error("Failed to refresh dashboard");
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="mt-6">
      <Tabs
        defaultValue="competitions"
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:flex p-1 bg-white border border-slate-200/90 shadow-2xs">
            <TabsTrigger value="competitions" className="text-xs sm:text-sm font-semibold">
              <Trophy className="h-4 w-4" />
              <span>My Competitions</span>
              <span className="hidden sm:inline-block ml-1 px-1.5 py-0.2 rounded-full bg-slate-100 text-[11px] text-slate-700">
                {registrations.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="certificates" className="text-xs sm:text-sm font-semibold">
              <Award className="h-4 w-4" />
              <span>My Certificates</span>
              <span className="hidden sm:inline-block ml-1 px-1.5 py-0.2 rounded-full bg-slate-100 text-[11px] text-slate-700">
                {profile.certificates?.length || 0}
              </span>
            </TabsTrigger>
            <TabsTrigger value="profile" className="text-xs sm:text-sm font-semibold">
              <User className="h-4 w-4" />
              <span className="truncate">Profile Details &amp; Resume</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="competitions" className="mt-0 focus-visible:outline-none">
          <CompetitionsTab
            registrations={registrations}
            teams={teams}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
          />
        </TabsContent>

        <TabsContent value="certificates" className="mt-0 focus-visible:outline-none">
          <CertificatesTab certificates={profile.certificates || []} />
        </TabsContent>

        <TabsContent value="profile" className="mt-0 focus-visible:outline-none">
          <ProfileDetailsTab profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

