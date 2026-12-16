"use client";

import * as React from "react";
import {
  Star,
  MessageSquarePlus,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listMentorFeedback, submitMentorFeedback } from "@/lib/mentor/api";
import { MentorFeedbackRecord } from "@/types/mentor";
import { formatDate } from "@/lib/participant/utils";
import { toast } from "sonner";

export default function MentorFeedbackPage() {
  const [feedbacks, setFeedbacks] = React.useState<MentorFeedbackRecord[]>([]);
  const [teamOptions, setTeamOptions] = React.useState<
    { id: string; name: string; projectTitle: string }[]
  >([]);
  const [sessionOptions, setSessionOptions] = React.useState<
    { id: string; title: string; teamIds: string[]; scheduledAt: string }[]
  >([]);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [filterTeamId, setFilterTeamId] = React.useState("all");

  // Form
  const [teamId, setTeamId] = React.useState("");
  const [sessionId, setSessionId] = React.useState("");
  const [category, setCategory] = React.useState<"team" | "session" | "milestone">(
    "session"
  );
  const [rating, setRating] = React.useState(5);
  const [comments, setComments] = React.useState("");
  const [improvements, setImprovements] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setError("");
    try {
      const data = await listMentorFeedback(filterTeamId);
      setFeedbacks(data.feedbacks);
      setTeamOptions(data.teamOptions);
      setSessionOptions(data.sessionOptions);
      if (!teamId && data.teamOptions[0]) {
        setTeamId(data.teamOptions[0].id);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load mentor feedback.");
    } finally {
      setLoading(false);
    }
  }, [filterTeamId, teamId]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const matchingSessions = React.useMemo(() => {
    if (!teamId) return sessionOptions;
    return sessionOptions.filter((s) => s.teamIds.includes(teamId));
  }, [sessionOptions, teamId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || comments.trim().length < 5) {
      toast.error("Please select a team and write comments (at least 5 characters).");
      return;
    }

    setSubmitting(true);
    try {
      await submitMentorFeedback({
        teamId,
        sessionId: sessionId || undefined,
        category,
        rating,
        comments: comments.trim(),
        improvements: improvements.trim(),
      });
      toast.success("Feedback submitted & shared with the team!");
      setComments("");
      setImprovements("");
      setSessionId("");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Feedback &amp; Remarks
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Give structured ratings, constructive comments, and improvement guidance after
          team checkpoints or sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submit Feedback Form */}
        <Card className="lg:col-span-5 p-5 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Submit New Feedback</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Assigned Team</label>
              <select
                value={teamId}
                onChange={(e) => {
                  setTeamId(e.target.value);
                  setSessionId("");
                }}
                required
                aria-label="Select assigned team"
                className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
              >
                {teamOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.projectTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Feedback Type</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "team" | "session" | "milestone")
                  }
                  aria-label="Feedback category"
                  className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
                >
                  <option value="session">Session Feedback</option>
                  <option value="team">Overall Team Review</option>
                  <option value="milestone">Milestone Check-in</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Related Session (Optional)
                </label>
                <select
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  aria-label="Related session"
                  className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
                >
                  <option value="">General / Not linked</option>
                  {matchingSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Rating ({rating}/5)
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      star <= rating
                        ? "bg-amber-50 border-amber-300 text-amber-500"
                        : "bg-white border-slate-200 text-slate-300"
                    }`}
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-4 w-4 ${star <= rating ? "fill-amber-400" : ""}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Comments &amp; Observations <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Share strengths observed in architecture, teamwork, or demo readiness..."
                required
                className="w-full rounded-lg border border-input bg-white p-2.5 text-xs text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Suggested Improvements
              </label>
              <textarea
                rows={2}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                placeholder="Actionable next steps before the next milestone or finale..."
                className="w-full rounded-lg border border-input bg-white p-2.5 text-xs text-slate-800"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-1.5" />
              )}
              Submit Feedback
            </Button>
          </form>
        </Card>

        {/* Submitted Feedback History */}
        <Card className="lg:col-span-7 p-5 sm:p-6 border-slate-200/90 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Submitted Feedback History ({feedbacks.length})
            </h2>
            <select
              value={filterTeamId}
              onChange={(e) => setFilterTeamId(e.target.value)}
              aria-label="Filter history by team"
              className="h-8 rounded-lg border border-input bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Assigned Teams</option>
              {teamOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {feedbacks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No feedback records found for the selected filter.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {fb.teamName}
                      </span>
                      <Badge variant="outline" className="text-[11px] capitalize">
                        {fb.category}
                      </Badge>
                      {fb.sessionTitle && (
                        <span className="text-[11px] text-blue-700 font-medium">
                          · {fb.sessionTitle}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      {fb.rating}/5
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{fb.comments}</p>

                  {fb.improvements && (
                    <div className="rounded-lg bg-white border border-slate-200/70 p-2.5 text-xs text-slate-600 flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-800">Improvements:</strong>{" "}
                        {fb.improvements}
                      </span>
                    </div>
                  )}

                  <p className="text-[10px] text-slate-400">
                    Submitted {formatDate(fb.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
