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
import { joinTeamByCode } from "@/lib/participant/api";
import { UserCheck, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface JoinTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function JoinTeamModal({
  isOpen,
  onClose,
  onSuccess,
}: JoinTeamModalProps) {
  const [code, setCode] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    setCode("");
    setError("");
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!code || code.trim().length < 5) {
      setError("Please enter a valid team code (e.g. HK-BYTM-42)");
      return;
    }

    setIsSubmitting(true);
    try {
      const team = await joinTeamByCode(code.trim());
      toast.success(`Successfully joined team "${team.name}"!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to join team.");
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
              <UserCheck className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Join a Team by Code
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Enter the 8-character code shared by your team leader to join their squad.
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
            <label htmlFor="joinCodeInput" className="text-xs font-semibold text-slate-700">
              Team Invite Code
            </label>
            <Input
              id="joinCodeInput"
              placeholder="e.g. HK-BYTM-42 or HK-NRNL-87"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-10 text-sm font-mono uppercase"
              required
            />
            <p className="text-[11px] text-slate-400">
              Code is case-insensitive.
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
              {isSubmitting ? "Joining..." : "Join Team"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

