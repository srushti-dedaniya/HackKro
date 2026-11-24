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
import { createTeam } from "@/lib/participant/api";
import { Users, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface CreateTeamModalProps {
  opportunities: Opportunity[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateTeamModal({
  opportunities,
  isOpen,
  onClose,
  onSuccess,
}: CreateTeamModalProps) {
  const [selectedOpportunityId, setSelectedOpportunityId] = React.useState("");
  const [teamName, setTeamName] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  // Filter team-eligible opportunities
  const teamOpportunities = opportunities.filter((o) => o.teamSize && o.teamSize.max > 1);

  React.useEffect(() => {
    if (teamOpportunities.length > 0 && !selectedOpportunityId) {
      setSelectedOpportunityId(teamOpportunities[0].id);
    }
    setError("");
    setTeamName("");
  }, [isOpen, teamOpportunities, selectedOpportunityId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!teamName || teamName.trim().length < 3) {
      setError("Team name must be at least 3 characters");
      return;
    }
    if (!selectedOpportunityId) {
      setError("Please select a competition");
      return;
    }

    setIsSubmitting(true);
    try {
      const newTeam = await createTeam({
        opportunityId: selectedOpportunityId,
        name: teamName.trim(),
      });
      toast.success(`Team "${newTeam.name}" created! Code: ${newTeam.code}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create team.");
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
              <Users className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Create a New Team
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Form your hackathon squad, invite teammates, and collaborate on your submission.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs rounded-lg bg-red-50 text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Select Competition
            </label>
            <select
              value={selectedOpportunityId}
              onChange={(e) => setSelectedOpportunityId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            >
              {teamOpportunities.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.title} (Max {op.teamSize?.max} members)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teamNameInput" className="text-xs font-semibold text-slate-700">
              Team Name
            </label>
            <Input
              id="teamNameInput"
              placeholder="e.g. Algo Avengers"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="h-10 text-sm"
              required
            />
            <p className="text-[11px] text-slate-400">
              A unique team code will be generated for your teammates to join.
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
              {isSubmitting ? "Creating..." : "Create Team"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

