"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitProjectModal } from "@/components/participant/submissions/SubmitProjectModal";
import { getMySubmissions, getMyRegistrations } from "@/lib/participant/api";
import { Submission, Registration } from "@/types/participant";
import { formatDate } from "@/lib/participant/utils";

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = React.useState<Submission[]>([]);
  const [registrations, setRegistrations] = React.useState<Registration[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [subs, regs] = await Promise.all([
        getMySubmissions(),
        getMyRegistrations(),
      ]);
      setSubmissions(subs);
      setRegistrations(regs);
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

  const getStatusBadge = (status: Submission["status"]) => {
    switch (status) {
      case "selected":
      case "shortlisted":
        return <Badge variant="success">Selected / Shortlisted</Badge>;
      case "review":
        return <Badge variant="warning">Under Review</Badge>;
      case "rejected":
        return <Badge variant="destructive">Not Shortlisted</Badge>;
      case "submitted":
      default:
        return <Badge variant="info">Submitted</Badge>;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Submissions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review milestone submissions, code repositories, demo links, and jury evaluation remarks.
          </p>
        </div>

        <Button
          onClick={() => setIsSubmitModalOpen(true)}
          disabled={registrations.length === 0}
          className="bg-blue-600 hover:bg-blue-700 font-semibold self-start sm:self-auto shadow-2xs gap-1.5"
        >
          <UploadCloud className="h-4 w-4" />
          New Deliverable Submission
        </Button>
      </div>

      {/* Submissions List */}
      {submissions.length > 0 ? (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs hover:border-slate-300 transition-all space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {sub.opportunityTitle}
                    </h3>
                    {getStatusBadge(sub.status)}
                  </div>
                  <p className="text-xs font-semibold text-blue-600">
                    Round: {sub.round}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Submitted on {formatDate(sub.submittedAt)}</span>
                </div>
              </div>

              {/* Deliverable URL */}
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Deliverable Asset URL
                  </span>
                  <p className="text-xs font-mono font-semibold text-slate-800 break-all">
                    {sub.value}
                  </p>
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-semibold bg-white border-slate-200 hover:bg-slate-50 shrink-0 self-start sm:self-auto"
                >
                  <a href={sub.value} target="_blank" rel="noopener noreferrer">
                    Open Project Link
                    <ExternalLink className="ml-1.5 h-3 w-3" />
                  </a>
                </Button>
              </div>

              {/* Mentor / Jury Feedback */}
              {sub.feedback && (
                <div className="flex items-start gap-3 rounded-xl bg-blue-50/50 border border-blue-100 p-3.5 text-xs">
                  <MessageSquare className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-bold text-blue-900">Jury &amp; Mentor Feedback:</span>
                    <p className="text-slate-700 leading-relaxed">{sub.feedback}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4 ring-8 ring-blue-50/50">
            <FileText className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            No Submissions Recorded
          </h3>
          <p className="text-sm text-slate-500 max-w-md mb-6">
            When you register for competitions, you will submit your code repositories, prototypes, and pitch presentations here.
          </p>
          <Button
            onClick={() => setIsSubmitModalOpen(true)}
            disabled={registrations.length === 0}
            className="font-semibold bg-blue-600 hover:bg-blue-700"
          >
            Create First Submission
          </Button>
        </div>
      )}

      {/* Modal */}
      <SubmitProjectModal
        registrations={registrations}
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

