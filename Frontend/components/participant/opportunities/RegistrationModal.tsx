"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Opportunity } from "@/types/participant";
import { registerForOpportunity } from "@/lib/participant/api";
import { Users, UserPlus, Check, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface RegistrationModalProps {
  opportunity: Opportunity | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function RegistrationModal({
  opportunity,
  isOpen,
  onClose,
  onSuccess,
}: RegistrationModalProps) {
  const [teamOption, setTeamOption] = React.useState<"solo" | "create" | "join">("create");
  const [teamName, setTeamName] = React.useState("");
  const [inviteCode, setInviteCode] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  // Determine valid options based on teamSize
  const allowsSolo = !opportunity?.teamSize || opportunity.teamSize.min === 1;
  const requiresTeam = opportunity?.teamSize && opportunity.teamSize.min > 1;

  React.useEffect(() => {
    if (requiresTeam) {
      setTeamOption("create");
    } else if (allowsSolo && !opportunity?.teamSize) {
      setTeamOption("solo");
    }
    setError("");
    setTeamName("");
    setInviteCode("");
  }, [opportunity, requiresTeam, allowsSolo]);

  if (!opportunity) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (teamOption === "create" && (!teamName || teamName.trim().length < 3)) {
      setError("Team name must be at least 3 characters");
      return;
    }

    if (teamOption === "join" && (!inviteCode || inviteCode.trim().length < 5)) {
      setError("Please provide a valid invite code (e.g. HK-BYTM-42)");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerForOpportunity({
        opportunityId: opportunity.id,
        teamOption,
        teamName: teamName.trim(),
        inviteCode: inviteCode.trim(),
      });

      toast.success(
        `Registered successfully! Your Pass ID is ${res.registration.passId}`
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to register. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Sparkles className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Register for Competition
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            {opportunity.title} · {opportunity.organizer}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs rounded-lg bg-red-50 text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Participation Mode Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">
              Participation Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {allowsSolo && (
                <button
                  type="button"
                  onClick={() => setTeamOption("solo")}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                    teamOption === "solo"
                      ? "border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Users className="h-4 w-4 mb-1" />
                  <span>Solo Entry</span>
                </button>
              )}

              {opportunity.teamSize && (
                <>
                  <button
                    type="button"
                    onClick={() => setTeamOption("create")}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                      teamOption === "create"
                        ? "border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <UserPlus className="h-4 w-4 mb-1" />
                    <span>Create Team</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTeamOption("join")}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                      teamOption === "join"
                        ? "border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Users className="h-4 w-4 mb-1" />
                    <span>Join with Code</span>
                  </button>
                </>
              )}
            </div>
            {requiresTeam && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-md font-medium">
                Note: This competition requires a team of {opportunity.teamSize?.min}–{opportunity.teamSize?.max} members.
              </p>
            )}
          </div>

          {/* Conditional inputs */}
          {teamOption === "create" && (
            <div className="space-y-1.5 animate-in fade-in-50 duration-150">
              <label htmlFor="teamName" className="text-xs font-semibold text-slate-700">
                Team Name
              </label>
              <Input
                id="teamName"
                placeholder="e.g. Byte Builders"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="h-10 text-sm"
                required
              />
              <p className="text-[11px] text-slate-400">
                You will become the Team Leader and receive a shareable invite code.
              </p>
            </div>
          )}

          {teamOption === "join" && (
            <div className="space-y-1.5 animate-in fade-in-50 duration-150">
              <label htmlFor="inviteCode" className="text-xs font-semibold text-slate-700">
                Team Invite Code
              </label>
              <Input
                id="inviteCode"
                placeholder="e.g. HK-BYTM-42 or HK-NRNL-87"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="h-10 text-sm uppercase font-mono"
                required
              />
              <p className="text-[11px] text-slate-400">
                Ask your team leader for the 8-character invite code.
              </p>
            </div>
          )}

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Check className="h-3.5 w-3.5 text-blue-600" /> Free Student Registration
            </div>
            <p>
              By registering, you agree to the competition rules and honor code. An official pass ID will be issued immediately.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 font-semibold"
            >
              {isSubmitting ? "Registering..." : "Confirm & Register"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

