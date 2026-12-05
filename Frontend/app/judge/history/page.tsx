"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ClipboardCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
  Eye,
  Lock,
  Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getEvaluationHistory, getEvaluationById } from "@/lib/judge/api";
import { EvaluationRecord } from "@/types/judge";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

const HISTORY_FILTERS = [
  { key: "all", label: "All" },
  { key: "final", label: "Finalized" },
  { key: "draft", label: "Drafts" },
];

export default function JudgeEvaluationHistoryPage() {
  const [records, setRecords] = React.useState<EvaluationRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const [selectedEval, setSelectedEval] = React.useState<EvaluationRecord | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  const loadHistory = React.useCallback(async () => {
    setError("");
    try {
      const data = await getEvaluationHistory({ search, status: statusFilter });
      setRecords(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load evaluation history.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleOpenDetail = async (id: string) => {
    try {
      const full = await getEvaluationById(id);
      setSelectedEval(full);
      setDetailOpen(true);
    } catch (err: any) {
      toast.error(err?.message || "Unable to open evaluation details.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Evaluation History
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Your personal record of saved drafts and finalized rubric evaluations.
          </p>
        </div>
        <Button onClick={loadHistory} variant="outline" size="sm" className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by team name, submission ID, event, or feedback..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
            aria-label="Search evaluation history"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {HISTORY_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === f.key
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {/* History List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : records.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <ClipboardCheck className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Evaluations Recorded Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Evaluations you save as drafts or finalize will appear here.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/judge/submissions">Browse Submission Queue</Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => (
            <Card
              key={rec.id}
              className="p-4 sm:p-5 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                    {rec.submissionCode || rec.submissionId}
                  </span>
                  {rec.submitterLabel && (
                    <Badge variant="info" className="text-[11px]">
                      <Users className="h-3 w-3" />
                      {rec.submitterLabel}
                    </Badge>
                  )}
                  <Badge variant={rec.status === "final" ? "success" : "warning"}>
                    {rec.status === "final" ? "Finalized" : "Draft"}
                  </Badge>
                  {rec.reviewDecision && (
                    <Badge variant="outline" className="capitalize text-[11px]">
                      Outcome: {rec.reviewDecision}
                    </Badge>
                  )}
                </div>

                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {rec.eventTitle || rec.opportunityId} ·{" "}
                  <span className="text-blue-700">{rec.round}</span>
                </h2>

                <p className="text-xs text-slate-600 line-clamp-1">
                  {rec.feedback || "No feedback entered yet."}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                  <span className="font-bold text-slate-800">
                    Score: {rec.totalScore} / {rec.maxPossibleScore}
                  </span>
                  <span>·</span>
                  <span>
                    {rec.status === "final" && rec.submittedAt
                      ? `Submitted: ${formatDate(rec.submittedAt)}`
                      : `Last Saved: ${formatDate(rec.updatedAt)}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenDetail(rec.id)}
                >
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  Breakdown
                </Button>
                <Button asChild size="sm" variant={rec.status === "draft" ? "subtle" : "outline"}>
                  <Link href={`/judge/submissions/${rec.submissionId}`}>
                    {rec.status === "draft" ? "Continue Draft" : "Open Submission"}
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Evaluation Detail Modal */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {selectedEval && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="text-base font-bold text-slate-900">
                    Evaluation Details ({selectedEval.submissionCode})
                  </DialogTitle>
                  <Badge variant={selectedEval.status === "final" ? "success" : "warning"}>
                    {selectedEval.status === "final" ? (
                      <span className="flex items-center gap-1">
                        <Lock className="h-3 w-3" /> Final
                      </span>
                    ) : (
                      "Draft"
                    )}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-slate-500">
                  {selectedEval.eventTitle} · {selectedEval.round}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Criterion Breakdown
                  </p>
                  {selectedEval.criteriaScores.map((c) => (
                    <div
                      key={c.criterionKey}
                      className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">{c.title}</span>
                      <span className="font-bold text-blue-700">
                        {c.score} / {c.maxScore}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-lg bg-blue-50 border border-blue-200 px-3 py-2.5 text-sm font-extrabold text-blue-800">
                    <span>Total Score</span>
                    <span>
                      {selectedEval.totalScore} / {selectedEval.maxPossibleScore}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Feedback
                  </p>
                  <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                    {selectedEval.feedback || "No feedback provided."}
                  </p>
                </div>

                {selectedEval.auditLogs && selectedEval.auditLogs.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Audit Log
                    </p>
                    <div className="space-y-1 text-[11px] text-slate-600">
                      {selectedEval.auditLogs.map((log, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {log.action === "final_submitted" ? "Final Submitted" : "Draft Saved"}
                          </span>
                          <span>{formatDate(log.at)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
