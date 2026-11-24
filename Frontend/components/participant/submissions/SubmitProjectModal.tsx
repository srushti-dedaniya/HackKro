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
import { Registration } from "@/types/participant";
import { createSubmission } from "@/lib/participant/api";
import { UploadCloud, Link as LinkIcon, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface SubmitProjectModalProps {
  registrations: Registration[];
  preselectedOpportunityId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function SubmitProjectModal({
  registrations,
  preselectedOpportunityId,
  isOpen,
  onClose,
  onSuccess,
}: SubmitProjectModalProps) {
  const [selectedOpId, setSelectedOpId] = React.useState("");
  const [roundName, setRoundName] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const registeredOpportunities = registrations
    .map((r) => r.opportunity)
    .filter(Boolean);

  React.useEffect(() => {
    if (preselectedOpportunityId) {
      setSelectedOpId(preselectedOpportunityId);
    } else if (registeredOpportunities.length > 0 && !selectedOpId) {
      setSelectedOpId(registeredOpportunities[0]!.id);
    }
  }, [preselectedOpportunityId, registeredOpportunities, selectedOpId, isOpen]);

  const currentOp = registeredOpportunities.find((o) => o?.id === selectedOpId);

  React.useEffect(() => {
    if (currentOp && currentOp.rounds.length > 0) {
      setRoundName(currentOp.rounds[0].name);
    }
    setError("");
    setLinkUrl("");
    setNotes("");
  }, [currentOp, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!selectedOpId) {
      setError("Please choose a competition");
      return;
    }
    if (!linkUrl || !linkUrl.startsWith("http")) {
      setError("Please enter a valid URL starting with http:// or https://");
      return;
    }

    setIsSubmitting(true);
    try {
      await createSubmission({
        opportunityId: selectedOpId,
        round: roundName || "Initial Milestone",
        type: "link",
        value: linkUrl.trim(),
        notes: notes.trim(),
      });

      toast.success("Project deliverable submitted successfully!");
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to submit project.");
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
              <UploadCloud className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Submit Project Deliverable
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Submit your repo, prototype, or video demo link for jury evaluation.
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
              Competition
            </label>
            <select
              value={selectedOpId}
              onChange={(e) => setSelectedOpId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            >
              {registeredOpportunities.map((op) => (
                <option key={op!.id} value={op!.id}>
                  {op!.title}
                </option>
              ))}
            </select>
          </div>

          {currentOp && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Evaluation Round
              </label>
              <select
                value={roundName}
                onChange={(e) => setRoundName(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                {currentOp.rounds.map((round, idx) => (
                  <option key={idx} value={round.name}>
                    {round.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="submissionUrl" className="text-xs font-semibold text-slate-700">
              Deliverable URL (GitHub / Figma / Drive / Loom)
            </label>
            <div className="relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                id="submissionUrl"
                placeholder="https://github.com/username/project"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="pl-9.5 h-10 text-sm font-mono"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notesInput" className="text-xs font-semibold text-slate-700">
              Notes for Reviewers (Optional)
            </label>
            <textarea
              id="notesInput"
              rows={3}
              placeholder="Brief description of features implemented, credentials to test, or special setup instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-xs ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            />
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
              {isSubmitting ? "Submitting..." : "Submit Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

