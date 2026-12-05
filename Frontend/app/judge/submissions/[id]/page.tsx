"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Lock,
  Save,
  Send,
  Shield,
  AlertCircle,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getJudgeSubmissionDetail,
  saveDraftEvaluation,
  submitFinalEvaluation,
} from "@/lib/judge/api";
import {
  JudgeSubmissionDetail,
  ReviewDecision,
} from "@/types/judge";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function JudgeSubmissionEvaluationPage() {
  const params = useParams();
  const router = useRouter();
  const submissionId = params?.id as string;

  const [detail, setDetail] = React.useState<JudgeSubmissionDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  // Evaluation form state
  const [scoresMap, setScoresMap] = React.useState<Record<string, string>>({});
  const [feedback, setFeedback] = React.useState("");
  const [reviewDecision, setReviewDecision] = React.useState<ReviewDecision>("review");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState("");

  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  const [isSubmittingFinal, setIsSubmittingFinal] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const loadDetail = React.useCallback(async () => {
    if (!submissionId) return;
    setError("");
    try {
      const res = await getJudgeSubmissionDetail(submissionId);
      setDetail(res);

      // Hydrate form state from existing draft or final evaluation
      const initialScores: Record<string, string> = {};
      if (res.rubric) {
        for (const c of res.rubric.criteria) {
          const existing = res.myEvaluation?.criteriaScores?.find(
            (s) => s.criterionKey === c.key
          );
          initialScores[c.key] =
            existing !== undefined ? String(existing.score) : "";
        }
      }
      setScoresMap(initialScores);
      setFeedback(res.myEvaluation?.feedback || "");
      setReviewDecision(res.myEvaluation?.reviewDecision || "review");
    } catch (err: any) {
      setError(err?.message || "Failed to load submission details.");
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  React.useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const isFinalized = detail?.myEvaluation?.status === "final";
  const criteria = React.useMemo(
    () => detail?.rubric?.criteria || [],
    [detail?.rubric]
  );

  // Automatic total score calculation
  const { totalScore, maxPossibleScore } = React.useMemo(() => {
    let sum = 0;
    for (const c of criteria) {
      const val = parseFloat(scoresMap[c.key] ?? "");
      if (!Number.isNaN(val) && val >= 0) {
        sum += val;
      }
    }
    return {
      totalScore: Math.round(sum * 100) / 100,
      maxPossibleScore: detail?.rubric?.totalMaxScore || 100,
    };
  }, [criteria, scoresMap, detail?.rubric?.totalMaxScore]);

  const validateScores = (requireAll: boolean) => {
    const errors: Record<string, string> = {};
    const parsedList: { criterionKey: string; score: number }[] = [];

    for (const c of criteria) {
      const raw = (scoresMap[c.key] ?? "").trim();
      if (raw === "") {
        if (requireAll && c.required) {
          errors[c.key] = `Required criterion "${c.title}" cannot be empty.`;
        }
        continue;
      }

      const num = Number(raw);
      if (Number.isNaN(num) || !Number.isFinite(num)) {
        errors[c.key] = "Must be a valid number.";
        continue;
      }
      if (num < 0) {
        errors[c.key] = "Score cannot be negative.";
        continue;
      }
      if (num > c.maxScore) {
        errors[c.key] = `Score cannot exceed maximum of ${c.maxScore}.`;
        continue;
      }

      parsedList.push({ criterionKey: c.key, score: Math.round(num * 100) / 100 });
    }

    if (requireAll && feedback.trim().length < 5) {
      errors._feedback = "Please enter constructive evaluation feedback (at least 5 characters).";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError("Please fix the highlighted validation errors before continuing.");
      return null;
    }

    setFormError("");
    return parsedList;
  };

  const handleScoreChange = (key: string, value: string, maxScore: number) => {
    setScoresMap((prev) => ({ ...prev, [key]: value }));

    // Instant inline feedback
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (value.trim() === "") {
        delete next[key];
      } else {
        const num = Number(value);
        if (Number.isNaN(num)) next[key] = "Enter a valid number.";
        else if (num < 0) next[key] = "Score cannot be negative.";
        else if (num > maxScore) next[key] = `Cannot exceed max (${maxScore}).`;
        else delete next[key];
      }
      return next;
    });
  };

  const handleSaveDraft = async () => {
    if (!detail || isFinalized) return;
    const parsedScores = validateScores(false);
    if (!parsedScores) return;

    setIsSavingDraft(true);
    try {
      await saveDraftEvaluation({
        submissionId: detail.submission.id,
        criteriaScores: parsedScores,
        totalScore,
        feedback,
        reviewDecision,
      });
      toast.success("Evaluation draft saved. You can resume anytime.");
      await loadDetail();
    } catch (err: any) {
      setFormError(err?.message || "Failed to save draft.");
      toast.error(err?.message || "Failed to save draft.");
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleOpenConfirmFinal = () => {
    if (!detail || isFinalized) return;
    const parsedScores = validateScores(true);
    if (!parsedScores) return;
    setConfirmOpen(true);
  };

  const handleConfirmFinalSubmit = async () => {
    if (!detail || isFinalized) return;
    const parsedScores = validateScores(true);
    if (!parsedScores) {
      setConfirmOpen(false);
      return;
    }

    setIsSubmittingFinal(true);
    try {
      await submitFinalEvaluation({
        submissionId: detail.submission.id,
        criteriaScores: parsedScores,
        totalScore,
        feedback: feedback.trim(),
        reviewDecision,
      });
      setConfirmOpen(false);
      toast.success("Final evaluation submitted and locked successfully!");
      await loadDetail();
    } catch (err: any) {
      setConfirmOpen(false);
      setFormError(err?.message || "Failed to submit final evaluation.");
      toast.error(err?.message || "Failed to submit final evaluation.");
    } finally {
      setIsSubmittingFinal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="p-8 text-center border-red-200 bg-red-50/40 space-y-3">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Access Restricted or Not Found</h2>
          <p className="text-sm text-slate-600">{error}</p>
          <Button asChild variant="outline" size="sm">
            <Link href="/judge/submissions">Back to Submission Queue</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const { submission, assignment, rubric, myEvaluation } = detail;
  const safeExternalUrl =
    submission.value && /^https?:\/\//i.test(submission.value) ? submission.value : null;
  const percentScore = maxPossibleScore > 0 ? Math.min(100, Math.round((totalScore / maxPossibleScore) * 100)) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="text-slate-600 -ml-2">
          <Link href="/judge/submissions" className="flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Submission Queue
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          {isFinalized ? (
            <Badge variant="success" className="py-1 px-3">
              <Lock className="h-3.5 w-3.5" />
              Final Evaluation Locked
            </Badge>
          ) : myEvaluation?.status === "draft" ? (
            <Badge variant="warning" className="py-1 px-3">
              <Clock className="h-3.5 w-3.5" />
              Draft Saved
            </Badge>
          ) : (
            <Badge variant="muted" className="py-1 px-3">
              Pending Evaluation
            </Badge>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Submission Preview & Deliverable Details (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold font-mono text-slate-800 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded">
                  {submission.submissionCode}
                </span>
                <Badge variant="info" className="text-[11px] font-semibold">
                  <Users className="h-3 w-3" />
                  {submission.submitterLabel}
                </Badge>
                {submission.isBlind && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                    <Shield className="h-3 w-3" />
                    Blind Judging Policy
                  </span>
                )}
              </div>

              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {submission.opportunityTitle}
              </h1>
              <p className="text-xs font-semibold text-blue-700">
                Round: {submission.round}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-500">Team / Submitter:</span>
                <span className="font-bold text-slate-900">{submission.submitterLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Participation Type:</span>
                <span className="font-semibold text-slate-800">
                  {submission.participationType || (submission.teamName ? "Team" : "Individual")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Submitted At:</span>
                <span className="font-semibold text-slate-800">{formatDate(submission.submittedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Evaluation Deadline:</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(assignment.evaluationDeadline)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Submission Status:</span>
                <Badge variant="outline" className="capitalize">
                  {submission.reviewStatus}
                </Badge>
              </div>
            </div>

            {/* Deliverable Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-blue-600" />
                Submitted Deliverable ({submission.type === "link" ? "Project Link" : "File URL"})
              </p>

              {safeExternalUrl ? (
                <div className="space-y-2">
                  <p className="text-xs font-mono text-slate-600 break-all bg-white border border-slate-200 rounded-lg p-2.5">
                    {safeExternalUrl}
                  </p>
                  <Button asChild variant="subtle" size="sm" className="w-full">
                    <a href={safeExternalUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      Open Submitted Project / File
                    </a>
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  No valid external URL attached to this submission.
                </p>
              )}
            </div>

            {/* Notes / Description */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-800">Author Notes / Description</p>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs text-slate-700 leading-relaxed min-h-[72px]">
                {submission.notes || "No additional project notes were included by the participant."}
              </div>
            </div>
          </Card>

          {/* Audit Timeline if evaluation exists */}
          {myEvaluation && myEvaluation.auditLogs && myEvaluation.auditLogs.length > 0 && (
            <Card className="p-5 border-slate-200/90 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Evaluation Audit Trail
              </h2>
              <div className="space-y-2">
                {myEvaluation.auditLogs.map((log, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 last:border-0 pb-2 last:pb-0"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {log.action === "final_submitted" ? "Final Submitted" : "Draft Saved"}
                      </span>
                      {log.note && <p className="text-[11px] text-slate-500">{log.note}</p>}
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatDate(log.at)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right: Rubric Evaluation Form (7 cols) */}
        <div className="lg:col-span-7">
          <Card className="p-5 sm:p-6 border-slate-200/90 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Rubric Evaluation Form
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Score each criterion within its maximum marks. Total is computed automatically.
                </p>
              </div>
              {rubric && (
                <Badge variant="outline" className="w-fit text-[11px]">
                  Rubric v{rubric.version} ·{" "}
                  {rubric.source === "development_default" ? "Dev Config" : "Official"}
                </Badge>
              )}
            </div>

            {rubric?.source === "development_default" && (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-800">
                <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                <span>
                  Loaded backend rubric configuration (v{rubric.version}). Scores are strictly validated against criterion bounds on both client and server.
                </span>
              </div>
            )}

            {formError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                <span>{formError}</span>
              </div>
            )}

            {!rubric ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800">Rubric Not Configured</p>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluation criteria for this round have not been configured in the database yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Criterion Inputs */}
                {criteria.map((c, idx) => {
                  const errMsg = fieldErrors[c.key];
                  const val = scoresMap[c.key] ?? "";
                  return (
                    <div
                      key={c.key}
                      className={`rounded-xl border p-4 transition-colors ${
                        errMsg
                          ? "border-red-300 bg-red-50/30"
                          : "border-slate-200/90 bg-slate-50/40"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <label
                            htmlFor={`criterion-${c.key}`}
                            className="text-sm font-bold text-slate-900 flex items-center gap-1.5"
                          >
                            <span>
                              {idx + 1}. {c.title}
                            </span>
                            {c.required && <span className="text-red-500">*</span>}
                          </label>
                          <p className="text-xs text-slate-600">{c.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Input
                            id={`criterion-${c.key}`}
                            type="number"
                            min={0}
                            max={c.maxScore}
                            step="0.5"
                            disabled={isFinalized}
                            value={val}
                            onChange={(e) =>
                              handleScoreChange(c.key, e.target.value, c.maxScore)
                            }
                            placeholder="0"
                            className="w-24 h-10 text-center font-bold text-slate-900 bg-white"
                            aria-describedby={errMsg ? `err-${c.key}` : undefined}
                          />
                          <span className="text-xs font-bold text-slate-500 w-16">
                            / {c.maxScore} pts
                          </span>
                        </div>
                      </div>
                      {errMsg && (
                        <p id={`err-${c.key}`} className="text-xs font-medium text-red-600 mt-2">
                          {errMsg}
                        </p>
                      )}
                    </div>
                  );
                })}

                {/* Auto-Calculated Total Score Summary */}
                <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      Total Computed Score
                    </span>
                    <span className="text-xl font-extrabold text-blue-700">
                      {totalScore} <span className="text-sm font-semibold text-slate-500">/ {maxPossibleScore}</span>
                    </span>
                  </div>
                  <Progress value={percentScore} className="h-2" />
                </div>

                {/* Review Decision (Existing Submission Statuses Only) */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="review-decision"
                    className="text-xs font-bold text-slate-700"
                  >
                    Review Status Recommendation
                  </label>
                  <select
                    id="review-decision"
                    disabled={isFinalized}
                    value={reviewDecision}
                    onChange={(e) => setReviewDecision(e.target.value as ReviewDecision)}
                    className="w-full h-10 rounded-lg border border-input bg-white px-3 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                  >
                    <option value="review">Reviewed (In Review)</option>
                    <option value="shortlisted">Shortlisted for Next Stage</option>
                    <option value="rejected">Not Recommended (Rejected)</option>
                  </select>
                </div>

                {/* Feedback / Comments */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="eval-feedback"
                    className="text-xs font-bold text-slate-700"
                  >
                    Judge Comments & Constructive Feedback <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="eval-feedback"
                    rows={4}
                    disabled={isFinalized}
                    value={feedback}
                    onChange={(e) => {
                      setFeedback(e.target.value);
                      if (fieldErrors._feedback && e.target.value.trim().length >= 5) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next._feedback;
                          return next;
                        });
                      }
                    }}
                    placeholder="Summarize technical strengths, weaknesses, and actionable suggestions..."
                    className="w-full rounded-lg border border-input bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-70"
                  />
                  {fieldErrors._feedback && (
                    <p className="text-xs font-medium text-red-600">{fieldErrors._feedback}</p>
                  )}
                </div>

                {/* Action Buttons */}
                {isFinalized ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-emerald-900">
                          Evaluation Finalized & Submitted
                        </p>
                        <p className="text-xs text-emerald-700">
                          Submitted on{" "}
                          {myEvaluation?.submittedAt
                            ? formatDate(myEvaluation.submittedAt)
                            : "recently"}
                          . Finalized evaluations are locked to maintain scoring integrity.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push("/judge/history")}
                      className="bg-white shrink-0"
                    >
                      View History
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSavingDraft || isSubmittingFinal}
                      onClick={handleSaveDraft}
                    >
                      {isSavingDraft ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Saving Draft...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Draft
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      disabled={isSavingDraft || isSubmittingFinal}
                      onClick={handleOpenConfirmFinal}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Submit Final Evaluation
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog for Final Submission */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Confirm Final Evaluation Submission
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 leading-relaxed pt-1">
              You are about to submit your final evaluation for{" "}
              <strong className="text-slate-900">{submission.submissionCode}</strong> with a
              total score of{" "}
              <strong className="text-blue-700">
                {totalScore}/{maxPossibleScore}
              </strong>
              . Once finalized, this evaluation is locked and cannot be edited or submitted again.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmittingFinal}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSubmittingFinal}
              onClick={handleConfirmFinalSubmit}
            >
              {isSubmittingFinal ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Finalizing...
                </>
              ) : (
                "Confirm & Finalize"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
