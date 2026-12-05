"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  FileEdit,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAssignedSubmissions } from "@/lib/judge/api";
import { JudgeSubmissionItem } from "@/types/judge";
import { formatDate } from "@/lib/participant/utils";

export default function JudgeMyEvaluationsPage() {
  const [submissions, setSubmissions] = React.useState<JudgeSubmissionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    async function load() {
      try {
        const all = await getAssignedSubmissions();
        setSubmissions(all.filter((s) => s.evaluationStatus !== "final"));
      } catch (err: any) {
        setError(err?.message || "Failed to load active evaluations.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const drafts = submissions.filter((s) => s.evaluationStatus === "draft");
  const pending = submissions.filter((s) => s.evaluationStatus === "pending");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            My Active Evaluations
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Resume saved evaluation drafts or begin pending reviews.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/judge/history">View Evaluation History</Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">No Pending or Draft Evaluations</h3>
          <p className="text-xs text-slate-500 mt-1">
            All assigned submissions have been evaluated! Visit Evaluation History to review submitted scores.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Saved Drafts */}
          {drafts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileEdit className="h-4 w-4 text-amber-600" />
                Saved Drafts ({drafts.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {drafts.map((item) => (
                  <Card
                    key={item.id}
                    className="p-4 sm:p-5 border-amber-200/80 bg-amber-50/20 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold font-mono text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded">
                            {item.submissionCode}
                          </span>
                          <Badge variant="info" className="text-[11px]">
                            <Users className="h-3 w-3" />
                            {item.submitterLabel}
                          </Badge>
                        </div>
                        <Badge variant="warning">
                          Draft ({item.myTotalScore}/{item.maxPossibleScore})
                        </Badge>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.opportunityTitle}
                      </h3>
                      <p className="text-xs text-blue-700 font-medium">{item.round}</p>
                      <p className="text-xs text-slate-500">
                        Submitted {formatDate(item.submittedAt)}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="subtle" className="w-full">
                      <Link href={`/judge/submissions/${item.id}`}>
                        Continue Draft Evaluation
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Pending Reviews */}
          {pending.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                Awaiting Evaluation ({pending.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pending.map((item) => (
                  <Card
                    key={item.id}
                    className="p-4 sm:p-5 border-slate-200/90 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold font-mono text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                            {item.submissionCode}
                          </span>
                          <Badge variant="info" className="text-[11px]">
                            <Users className="h-3 w-3" />
                            {item.submitterLabel}
                          </Badge>
                        </div>
                        <Badge variant="muted">Pending</Badge>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.opportunityTitle}
                      </h3>
                      <p className="text-xs text-blue-700 font-medium">{item.round}</p>
                      <p className="text-xs text-slate-500">
                        {item.submitterLabel} · Submitted {formatDate(item.submittedAt)}
                      </p>
                    </div>
                    <Button asChild size="sm" className="w-full">
                      <Link href={`/judge/submissions/${item.id}`}>
                        Start Evaluation
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
