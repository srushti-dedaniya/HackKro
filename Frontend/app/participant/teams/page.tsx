"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  KeyRound,
  Shield,
  Copy,
  Check,
  Mail,
  UserCheck,
  Clock,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CreateTeamModal } from "@/components/participant/teams/CreateTeamModal";
import { JoinTeamModal } from "@/components/participant/teams/JoinTeamModal";
import {
  getMyTeams,
  getTeamInvitations,
  getOpportunities,
  respondToInvitation,
  getProfile,
} from "@/lib/participant/api";
import { Team, TeamInvitation, Opportunity, ParticipantProfile } from "@/types/participant";
import { getInitials, formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function TeamsPage() {
  const [teams, setTeams] = React.useState<Team[]>([]);
  const [invitations, setInvitations] = React.useState<TeamInvitation[]>([]);
  const [opportunities, setOpportunities] = React.useState<Opportunity[]>([]);
  const [profile, setProfile] = React.useState<ParticipantProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [isJoinOpen, setIsJoinOpen] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      const [tms, invs, opps, prof] = await Promise.all([
        getMyTeams(),
        getTeamInvitations(),
        getOpportunities(),
        getProfile(),
      ]);
      setTeams(tms);
      setInvitations(invs);
      setOpportunities(opps);
      setProfile(prof);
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

  const handleCopyCode = (code: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Invite code ${code} copied to clipboard!`);
      setTimeout(() => setCopiedCode(null), 2500);
    }
  };

  const handleInvitation = async (invId: string, accept: boolean) => {
    try {
      await respondToInvitation(invId, accept);
      toast.success(accept ? "Invitation accepted!" : "Invitation declined");
      loadData();
    } catch {
      toast.error("Failed to respond to invitation");
    }
  };

  const pendingInvitations = invitations.filter((i) => i.status === "pending");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Teams
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your hackathon squads, share team join codes, and respond to member invitations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsJoinOpen(true)}
            className="text-xs font-semibold border-slate-200 bg-white hover:bg-slate-50 gap-1.5"
          >
            <KeyRound className="h-3.5 w-3.5 text-slate-600" />
            Join with Code
          </Button>

          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 shadow-2xs gap-1.5"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Team
          </Button>
        </div>
      </div>

      {/* Pending Invitations Alert Section */}
      {pendingInvitations.length > 0 && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Mail className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold text-slate-900">
              Pending Team Invitations ({pendingInvitations.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col justify-between rounded-xl bg-white border border-indigo-100 p-4 shadow-2xs gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{inv.teamName}</span>
                    <span className="text-[11px] text-slate-400">{formatDate(inv.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    For <span className="font-semibold text-slate-800">{inv.opportunityTitle}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Invited by {inv.from}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Button
                    size="sm"
                    onClick={() => handleInvitation(inv.id, true)}
                    className="flex-1 h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700"
                  >
                    Accept Invite
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleInvitation(inv.id, false)}
                    className="h-8 text-xs font-semibold border-slate-200 hover:bg-slate-50 text-slate-600"
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Active Teams Grid */}
      {teams.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {teams.map((team) => {
            const isLeader = team.leaderId === profile?.id;

            return (
              <div
                key={team.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs hover:border-slate-300 transition-all space-y-4"
              >
                {/* Team Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{team.name}</h3>
                      {isLeader && (
                        <Badge variant="info" className="text-[10px] py-0 font-bold">
                          <Shield className="h-3 w-3 mr-0.5" /> Leader
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      {team.opportunityTitle || "Registered Hackathon"}
                    </p>
                  </div>

                  {/* Team Invite Code Chip */}
                  <div className="flex items-center gap-1.5 self-start bg-slate-50 border border-slate-200 rounded-lg p-1.5 pl-2.5 shrink-0">
                    <span className="text-[11px] text-slate-400 font-mono">Code:</span>
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {team.code}
                    </span>
                    <button
                      onClick={() => handleCopyCode(team.code)}
                      className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-900 transition-colors"
                      title="Copy invite code"
                    >
                      {copiedCode === team.code ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Team Members List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500 uppercase tracking-wider">
                      Members ({team.members.length} / {team.maxSize})
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {team.maxSize - team.members.length} spots remaining
                    </span>
                  </div>

                  <div className="space-y-2">
                    {team.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/70 border border-slate-100"
                      >
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 rounded-lg">
                            <AvatarFallback className="rounded-lg text-xs bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold">
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-xs font-bold text-slate-800">
                              {member.name}{" "}
                              {member.id === profile?.id && (
                                <span className="text-blue-600 font-normal">(You)</span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                              {member.email}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                            member.role === "leader"
                              ? "bg-amber-100/80 text-amber-800"
                              : "bg-slate-200/70 text-slate-700"
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Created {formatDate(team.createdAt)}</span>
                  </div>

                  {team.opportunityId && (
                    <Button
                      asChild
                      variant="link"
                      size="sm"
                      className="text-xs font-semibold p-0 h-auto text-blue-600"
                    >
                      <Link href={`/participant/opportunities/${team.opportunityId}`}>
                        View Competition Details &rarr;
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4 ring-8 ring-blue-50/50">
            <Users className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No Teams Formed Yet</h3>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            Hackathons are better together! Create a new team squad or join an existing team using a code shared by your friends.
          </p>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsJoinOpen(true)}
              variant="outline"
              className="font-semibold"
            >
              Join with Code
            </Button>
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="font-semibold bg-blue-600 hover:bg-blue-700"
            >
              Create Team
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateTeamModal
        opportunities={opportunities}
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />

      <JoinTeamModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

