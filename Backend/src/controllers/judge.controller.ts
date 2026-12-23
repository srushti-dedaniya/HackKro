import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { JudgeAssignment } from "../models/judge-assignment.model";
import { Opportunity } from "../models/opportunity.model";
import { Submission, ISubmission } from "../models/submission.model";
import { Rubric, IRubric } from "../models/rubric.model";
import { Evaluation, IEvaluation } from "../models/evaluation.model";
import { Team } from "../models/team.model";
import { Registration } from "../models/registration.model";
import { Participant } from "../models/participant.model";
import { Notification } from "../models/notification.model";
import { triggerFeedbackReceivedEmails } from "../services/notification-events.service";
import {
  saveDraftEvaluationSchema,
  submitFinalEvaluationSchema,
} from "../validators/judge.validator";
import { sendSuccess, sendError } from "../utils/response";

function formatSubmissionCode(id: string): string {
  return `SUB-${id.slice(-6).toUpperCase()}`;
}

interface SubmitterContextMaps {
  teamById: Map<string, string>;
  teamByParticipantEvent: Map<string, string>;
  regByParticipantEvent: Map<string, { teamName?: string; name?: string }>;
  participantNameById: Map<string, string>;
}

async function resolveSubmitterContext(
  submissions: ISubmission[]
): Promise<SubmitterContextMaps> {
  const validTeamIds = submissions
    .map((s) => s.teamId)
    .filter((id): id is string => Boolean(id && mongoose.Types.ObjectId.isValid(id)));
  const oppIds = Array.from(new Set(submissions.map((s) => s.opportunityId)));
  const participantIds = Array.from(
    new Set(submissions.map((s) => s.participantId.toString()))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const teamConditions: any[] = [];
  if (validTeamIds.length > 0) {
    teamConditions.push({ _id: { $in: validTeamIds } });
  }
  if (oppIds.length > 0 && participantIds.length > 0) {
    teamConditions.push({
      opportunityId: { $in: oppIds },
      "members.participantId": { $in: participantIds },
    });
  }

  const [teams, registrations, participants] = await Promise.all([
    teamConditions.length > 0 ? Team.find({ $or: teamConditions }) : Promise.resolve([]),
    oppIds.length > 0 && participantIds.length > 0
      ? Registration.find({
          opportunityId: { $in: oppIds },
          participantId: { $in: participantIds },
          status: { $ne: "cancelled" },
        })
      : Promise.resolve([]),
    participantIds.length > 0
      ? Participant.find({ _id: { $in: participantIds } }, "fullName")
      : Promise.resolve([]),
  ]);

  const teamById = new Map<string, string>();
  const teamByParticipantEvent = new Map<string, string>();

  for (const t of teams) {
    teamById.set(t._id.toString(), t.name);
    for (const m of t.members) {
      if (m.participantId) {
        teamByParticipantEvent.set(`${m.participantId.toString()}::${t.opportunityId}`, t.name);
      }
    }
  }

  const regByParticipantEvent = new Map<string, { teamName?: string; name?: string }>();
  for (const r of registrations) {
    regByParticipantEvent.set(`${r.participantId.toString()}::${r.opportunityId}`, {
      teamName: r.teamName,
      name: r.name,
    });
  }

  const participantNameById = new Map<string, string>();
  for (const p of participants) {
    participantNameById.set(p._id.toString(), p.fullName);
  }

  return { teamById, teamByParticipantEvent, regByParticipantEvent, participantNameById };
}

function sanitizeSubmissionForJudge(
  sub: ISubmission,
  rubric: IRubric | null,
  ctx: SubmitterContextMaps,
  myEval: IEvaluation | null
) {
  const isBlind = rubric ? rubric.isBlind : false;
  const subIdStr = sub._id.toString();
  const pidStr = sub.participantId.toString();
  const regInfo = ctx.regByParticipantEvent.get(`${pidStr}::${sub.opportunityId}`);
  const participantFullName = ctx.participantNameById.get(pidStr) || regInfo?.name || null;

  const resolvedTeamName =
    (sub.teamId ? ctx.teamById.get(sub.teamId) : undefined) ||
    ctx.teamByParticipantEvent.get(`${pidStr}::${sub.opportunityId}`) ||
    regInfo?.teamName ||
    null;

  // Never expose participant PII (email, phone, college, passwordHash, etc.)
  const teamName = isBlind ? null : resolvedTeamName;
  const displaySubmitter = isBlind
    ? `Anonymous Entry (${formatSubmissionCode(subIdStr)})`
    : resolvedTeamName
    ? `Team: ${resolvedTeamName}`
    : participantFullName
    ? `Solo: ${participantFullName}`
    : "Registered Entry";

  const evaluationStatus: "pending" | "draft" | "final" = myEval
    ? myEval.status
    : "pending";

  return {
    id: subIdStr,
    submissionCode: formatSubmissionCode(subIdStr),
    opportunityId: sub.opportunityId,
    opportunityTitle: sub.opportunityTitle,
    round: sub.round,
    teamName,
    participationType: teamName ? "Team" : "Individual",
    submitterLabel: displaySubmitter,
    isBlind,
    type: sub.type,
    value: sub.value,
    notes: sub.notes || "",
    reviewStatus: sub.status,
    evaluationStatus,
    myEvaluationId: myEval ? myEval._id.toString() : null,
    myTotalScore: myEval ? myEval.totalScore : null,
    maxPossibleScore: rubric ? rubric.totalMaxScore : myEval?.maxPossibleScore || null,
    submittedAt: sub.submittedAt,
  };
}

async function getJudgeAssignmentMap(judgeId: mongoose.Types.ObjectId) {
  const assignments = await JudgeAssignment.find({ judgeId }).sort({
    evaluationDeadline: 1,
  });
  return assignments;
}

function validateAndComputeScores(
  inputScores: { criterionKey: string; score: number }[],
  rubric: IRubric,
  isFinal: boolean,
  clientTotalScore?: number
) {
  const criteriaMap = new Map(rubric.criteria.map((c) => [c.key, c]));
  const seenKeys = new Set<string>();
  const normalizedScores: {
    criterionKey: string;
    title: string;
    maxScore: number;
    score: number;
  }[] = [];

  for (const item of inputScores) {
    if (seenKeys.has(item.criterionKey)) {
      return { error: `Duplicate score entry for criterion '${item.criterionKey}'.` };
    }
    const criterion = criteriaMap.get(item.criterionKey);
    if (!criterion) {
      return { error: `Unknown rubric criterion key: '${item.criterionKey}'.` };
    }
    if (typeof item.score !== "number" || Number.isNaN(item.score) || item.score < 0) {
      return { error: `Score for '${criterion.title}' cannot be negative.` };
    }
    if (item.score > criterion.maxScore) {
      return {
        error: `Score for '${criterion.title}' (${item.score}) exceeds maximum allowed (${criterion.maxScore}).`,
      };
    }
    seenKeys.add(item.criterionKey);
    normalizedScores.push({
      criterionKey: criterion.key,
      title: criterion.title,
      maxScore: criterion.maxScore,
      score: Math.round(item.score * 100) / 100,
    });
  }

  if (isFinal) {
    for (const criterion of rubric.criteria) {
      if (criterion.required && !seenKeys.has(criterion.key)) {
        return {
          error: `Required rubric criterion '${criterion.title}' cannot be left empty when submitting final evaluation.`,
        };
      }
    }
  }

  const computedTotal =
    Math.round(normalizedScores.reduce((sum, s) => sum + s.score, 0) * 100) / 100;

  if (
    typeof clientTotalScore === "number" &&
    Math.abs(clientTotalScore - computedTotal) > 0.01
  ) {
    return {
      error: `Submitted total score (${clientTotalScore}) does not match the sum of criterion scores (${computedTotal}).`,
    };
  }

  return { normalizedScores, computedTotal };
}

export async function getJudgeDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const assignments = await getJudgeAssignmentMap(judge._id);

    if (assignments.length === 0) {
      return sendSuccess(res, {
        summary: {
          totalAssignedEvents: 0,
          assignedRoundsCount: 0,
          totalAssignedSubmissions: 0,
          pendingReviews: 0,
          draftEvaluations: 0,
          completedEvaluations: 0,
          upcomingDeadlinesCount: 0,
        },
        assignedEvents: [],
        upcomingDeadlines: [],
        pendingSubmissions: [],
        recentActivity: [],
      });
    }

    const opportunityIds = Array.from(new Set(assignments.map((a) => a.opportunityId)));
    const pairFilters = assignments.map((a) => ({
      opportunityId: a.opportunityId,
      round: a.round,
    }));

    const [opportunities, submissions, myEvaluations, rubrics] = await Promise.all([
      Opportunity.find({ _id: { $in: opportunityIds } }),
      Submission.find({ $or: pairFilters }).sort({ submittedAt: -1 }),
      Evaluation.find({ judgeId: judge._id }).sort({ updatedAt: -1 }),
      Rubric.find({ $or: pairFilters }),
    ]);

    const oppMap = new Map(opportunities.map((o) => [o._id, o]));
    const evalMap = new Map(myEvaluations.map((e) => [e.submissionId.toString(), e]));
    const rubricMap = new Map(rubrics.map((r) => [`${r.opportunityId}::${r.round}`, r]));
    const submitterCtx = await resolveSubmitterContext(submissions);

    let draftEvaluations = 0;
    let completedEvaluations = 0;
    let pendingReviews = 0;

    const pendingSubmissions: any[] = [];
    for (const sub of submissions) {
      const myEval = evalMap.get(sub._id.toString()) || null;
      if (!myEval) {
        pendingReviews++;
        if (pendingSubmissions.length < 5) {
          const rubric = rubricMap.get(`${sub.opportunityId}::${sub.round}`) || null;
          pendingSubmissions.push(sanitizeSubmissionForJudge(sub, rubric, submitterCtx, null));
        }
      } else if (myEval.status === "draft") {
        draftEvaluations++;
        if (pendingSubmissions.length < 5) {
          const rubric = rubricMap.get(`${sub.opportunityId}::${sub.round}`) || null;
          pendingSubmissions.push(sanitizeSubmissionForJudge(sub, rubric, submitterCtx, myEval));
        }
      } else if (myEval.status === "final") {
        completedEvaluations++;
      }
    }

    const now = Date.now();
    const assignedEvents = assignments.map((a) => {
      const opp = oppMap.get(a.opportunityId);
      const roundSubs = submissions.filter(
        (s) => s.opportunityId === a.opportunityId && s.round === a.round
      );
      let roundPending = 0;
      let roundDraft = 0;
      let roundCompleted = 0;

      for (const s of roundSubs) {
        const ev = evalMap.get(s._id.toString());
        if (!ev) roundPending++;
        else if (ev.status === "draft") roundDraft++;
        else roundCompleted++;
      }

      return {
        assignmentId: a._id.toString(),
        opportunityId: a.opportunityId,
        title: opp?.title || a.opportunityId,
        organizer: opp?.organizer || "HackKro",
        category: opp?.category || "hackathon",
        mode: opp?.mode || "Online",
        description: opp?.description || "",
        round: a.round,
        evaluationDeadline: a.evaluationDeadline,
        status: a.status,
        totalSubmissions: roundSubs.length,
        pendingReviews: roundPending + roundDraft,
        draftReviews: roundDraft,
        completedReviews: roundCompleted,
      };
    });

    const upcomingDeadlines = assignedEvents
      .filter((e) => new Date(e.evaluationDeadline).getTime() >= now && e.status !== "completed")
      .sort(
        (a, b) =>
          new Date(a.evaluationDeadline).getTime() - new Date(b.evaluationDeadline).getTime()
      );

    const subById = new Map(submissions.map((s) => [s._id.toString(), s]));

    const recentActivity = myEvaluations.slice(0, 5).map((ev) => {
      const opp = oppMap.get(ev.opportunityId);
      const sub = subById.get(ev.submissionId.toString());
      const rubric = rubricMap.get(`${ev.opportunityId}::${ev.round}`) || null;
      const sanitizedSub = sub
        ? sanitizeSubmissionForJudge(sub, rubric, submitterCtx, ev)
        : null;
      return {
        id: ev._id.toString(),
        submissionId: ev.submissionId.toString(),
        submissionCode: formatSubmissionCode(ev.submissionId.toString()),
        teamName: sanitizedSub?.teamName || null,
        submitterLabel: sanitizedSub?.submitterLabel || null,
        opportunityId: ev.opportunityId,
        eventTitle: opp?.title || ev.opportunityId,
        round: ev.round,
        totalScore: ev.totalScore,
        maxPossibleScore: ev.maxPossibleScore,
        status: ev.status,
        reviewDecision: ev.reviewDecision,
        updatedAt: ev.updatedAt,
        submittedAt: ev.submittedAt,
      };
    });

    return sendSuccess(res, {
      summary: {
        totalAssignedEvents: opportunityIds.length,
        assignedRoundsCount: assignments.length,
        totalAssignedSubmissions: submissions.length,
        pendingReviews,
        draftEvaluations,
        completedEvaluations,
        upcomingDeadlinesCount: upcomingDeadlines.length,
      },
      assignedEvents,
      upcomingDeadlines,
      pendingSubmissions,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAssignedEvents(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const { search, status } = req.query;

    const assignments = await getJudgeAssignmentMap(judge._id);
    if (assignments.length === 0) {
      return sendSuccess(res, []);
    }

    const opportunityIds = Array.from(new Set(assignments.map((a) => a.opportunityId)));
    const pairFilters = assignments.map((a) => ({
      opportunityId: a.opportunityId,
      round: a.round,
    }));

    const [opportunities, submissions, myEvaluations] = await Promise.all([
      Opportunity.find({ _id: { $in: opportunityIds } }),
      Submission.find({ $or: pairFilters }),
      Evaluation.find({ judgeId: judge._id }),
    ]);

    const oppMap = new Map(opportunities.map((o) => [o._id, o]));
    const evalMap = new Map(myEvaluations.map((e) => [e.submissionId.toString(), e]));

    let result = assignments.map((a) => {
      const opp = oppMap.get(a.opportunityId);
      const roundSubs = submissions.filter(
        (s) => s.opportunityId === a.opportunityId && s.round === a.round
      );
      let pending = 0;
      let draft = 0;
      let completed = 0;
      for (const s of roundSubs) {
        const ev = evalMap.get(s._id.toString());
        if (!ev) pending++;
        else if (ev.status === "draft") draft++;
        else completed++;
      }

      return {
        assignmentId: a._id.toString(),
        opportunityId: a.opportunityId,
        title: opp?.title || a.opportunityId,
        organizer: opp?.organizer || "HackKro",
        category: opp?.category || "hackathon",
        mode: opp?.mode || "Online",
        description: opp?.description || "",
        round: a.round,
        evaluationDeadline: a.evaluationDeadline,
        status: a.status,
        totalSubmissions: roundSubs.length,
        pendingReviews: pending + draft,
        draftReviews: draft,
        completedReviews: completed,
      };
    });

    if (status && typeof status === "string" && status !== "all") {
      result = result.filter((item) => item.status === status.toLowerCase());
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.round.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      );
    }

    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getAssignedSubmissions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const { search, eventId, round, reviewStatus, evaluationStatus } = req.query;

    const assignments = await getJudgeAssignmentMap(judge._id);
    if (assignments.length === 0) {
      return sendSuccess(res, []);
    }

    // Filter assignments if eventId or round query specified
    const allowedPairs = assignments.filter((a) => {
      if (eventId && eventId !== "all" && a.opportunityId !== eventId) return false;
      if (round && round !== "all" && a.round !== round) return false;
      return true;
    });

    if (allowedPairs.length === 0) {
      return sendSuccess(res, []);
    }

    const pairFilters = allowedPairs.map((a) => ({
      opportunityId: a.opportunityId,
      round: a.round,
    }));

    const subQuery: any = { $or: pairFilters };
    if (reviewStatus && reviewStatus !== "all") {
      subQuery.status = reviewStatus;
    }

    const [submissions, myEvaluations, rubrics] = await Promise.all([
      Submission.find(subQuery).sort({ submittedAt: -1 }),
      Evaluation.find({ judgeId: judge._id }),
      Rubric.find({ $or: pairFilters }),
    ]);

    const evalMap = new Map(myEvaluations.map((e) => [e.submissionId.toString(), e]));
    const rubricMap = new Map(rubrics.map((r) => [`${r.opportunityId}::${r.round}`, r]));
    const submitterCtx = await resolveSubmitterContext(submissions);

    let sanitized = submissions.map((sub) => {
      const rubric = rubricMap.get(`${sub.opportunityId}::${sub.round}`) || null;
      const myEval = evalMap.get(sub._id.toString()) || null;
      return sanitizeSubmissionForJudge(sub, rubric, submitterCtx, myEval);
    });

    if (evaluationStatus && typeof evaluationStatus === "string" && evaluationStatus !== "all") {
      const target = evaluationStatus.toLowerCase();
      sanitized = sanitized.filter((item) => {
        if (target === "evaluated") return item.evaluationStatus === "final";
        return item.evaluationStatus === target;
      });
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim().toLowerCase();
      sanitized = sanitized.filter(
        (item) =>
          item.submissionCode.toLowerCase().includes(q) ||
          item.opportunityTitle.toLowerCase().includes(q) ||
          item.round.toLowerCase().includes(q) ||
          item.submitterLabel.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q)
      );
    }

    return sendSuccess(res, sanitized);
  } catch (err) {
    next(err);
  }
}

export async function getJudgeSubmissionDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid submission ID format.", 400);
    }

    const submission = await Submission.findById(id);
    if (!submission) {
      return sendError(res, "Submission not found.", 404);
    }

    // Strict backend assignment isolation check
    const assignment = await JudgeAssignment.findOne({
      judgeId: judge._id,
      opportunityId: submission.opportunityId,
      round: submission.round,
    });

    if (!assignment) {
      return sendError(
        res,
        "Access denied: You are not assigned to evaluate this event or round.",
        403
      );
    }

    const [rubric, myEvaluation, opportunity] = await Promise.all([
      Rubric.findOne({
        opportunityId: submission.opportunityId,
        round: submission.round,
      }),
      Evaluation.findOne({
        judgeId: judge._id,
        submissionId: submission._id,
      }),
      Opportunity.findById(submission.opportunityId),
    ]);

    const submitterCtx = await resolveSubmitterContext([submission]);
    const sanitizedSubmission = sanitizeSubmissionForJudge(
      submission,
      rubric,
      submitterCtx,
      myEvaluation
    );

    return sendSuccess(res, {
      submission: sanitizedSubmission,
      assignment: {
        id: assignment._id.toString(),
        evaluationDeadline: assignment.evaluationDeadline,
        status: assignment.status,
      },
      event: opportunity
        ? {
            id: opportunity._id,
            title: opportunity.title,
            organizer: opportunity.organizer,
            category: opportunity.category,
            mode: opportunity.mode,
          }
        : null,
      rubric: rubric
        ? {
            id: rubric._id.toString(),
            version: rubric.version,
            source: rubric.source,
            isBlind: rubric.isBlind,
            totalMaxScore: rubric.totalMaxScore,
            criteria: rubric.criteria,
          }
        : null,
      myEvaluation: myEvaluation || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function saveDraftEvaluation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const validated = saveDraftEvaluationSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(validated.submissionId)) {
      return sendError(res, "Invalid submission ID format.", 400);
    }

    const submission = await Submission.findById(validated.submissionId);
    if (!submission) {
      return sendError(res, "Submission not found.", 404);
    }

    const assignment = await JudgeAssignment.findOne({
      judgeId: judge._id,
      opportunityId: submission.opportunityId,
      round: submission.round,
    });

    if (!assignment) {
      return sendError(
        res,
        "Access denied: You cannot evaluate a submission outside your assigned events and rounds.",
        403
      );
    }

    const rubric = await Rubric.findOne({
      opportunityId: submission.opportunityId,
      round: submission.round,
    });

    if (!rubric) {
      return sendError(
        res,
        "Evaluation rubric is not configured for this round.",
        400
      );
    }

    const existingEval = await Evaluation.findOne({
      judgeId: judge._id,
      submissionId: submission._id,
    });

    if (existingEval && existingEval.status === "final") {
      return sendError(
        res,
        "Finalized evaluations are locked and cannot be modified as a draft.",
        409
      );
    }

    const scoreValidation = validateAndComputeScores(
      validated.criteriaScores,
      rubric,
      false,
      validated.totalScore
    );

    if ("error" in scoreValidation) {
      return sendError(res, scoreValidation.error, 400);
    }

    const { normalizedScores, computedTotal } = scoreValidation;

    let evaluation: IEvaluation;
    if (existingEval) {
      existingEval.criteriaScores = normalizedScores;
      existingEval.totalScore = computedTotal;
      existingEval.maxPossibleScore = rubric.totalMaxScore;
      existingEval.feedback = validated.feedback;
      existingEval.reviewDecision = validated.reviewDecision;
      existingEval.status = "draft";
      existingEval.auditLogs.push({
        action: "draft_saved",
        by: judge._id,
        at: new Date(),
        note: "Draft evaluation updated",
      });
      evaluation = await existingEval.save();
    } else {
      evaluation = await Evaluation.create({
        submissionId: submission._id,
        opportunityId: submission.opportunityId,
        round: submission.round,
        judgeId: judge._id,
        criteriaScores: normalizedScores,
        totalScore: computedTotal,
        maxPossibleScore: rubric.totalMaxScore,
        feedback: validated.feedback,
        reviewDecision: validated.reviewDecision,
        status: "draft",
        rubricSnapshot: {
          version: rubric.version,
          source: rubric.source,
          criteria: rubric.criteria.map((c) => ({
            key: c.key,
            title: c.title,
            maxScore: c.maxScore,
            required: c.required,
          })),
        },
        auditLogs: [
          {
            action: "draft_saved",
            by: judge._id,
            at: new Date(),
            note: "Initial draft saved",
          },
        ],
      });
    }

    if (submission.status === "submitted") {
      submission.status = "review";
      await submission.save();
    }

    return sendSuccess(res, evaluation, "Evaluation draft saved successfully");
  } catch (err) {
    next(err);
  }
}

export async function submitFinalEvaluation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const validated = submitFinalEvaluationSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(validated.submissionId)) {
      return sendError(res, "Invalid submission ID format.", 400);
    }

    const submission = await Submission.findById(validated.submissionId);
    if (!submission) {
      return sendError(res, "Submission not found.", 404);
    }

    const assignment = await JudgeAssignment.findOne({
      judgeId: judge._id,
      opportunityId: submission.opportunityId,
      round: submission.round,
    });

    if (!assignment) {
      return sendError(
        res,
        "Access denied: You cannot submit an evaluation for an unassigned submission.",
        403
      );
    }

    const rubric = await Rubric.findOne({
      opportunityId: submission.opportunityId,
      round: submission.round,
    });

    if (!rubric) {
      return sendError(
        res,
        "Evaluation rubric is not configured for this round.",
        400
      );
    }

    const existingEval = await Evaluation.findOne({
      judgeId: judge._id,
      submissionId: submission._id,
    });

    if (existingEval && existingEval.status === "final") {
      return sendError(
        res,
        "Duplicate submission rejected: You have already submitted a final evaluation for this entry.",
        409
      );
    }

    const scoreValidation = validateAndComputeScores(
      validated.criteriaScores,
      rubric,
      true,
      validated.totalScore
    );

    if ("error" in scoreValidation) {
      return sendError(res, scoreValidation.error, 400);
    }

    const { normalizedScores, computedTotal } = scoreValidation;
    const now = new Date();

    let evaluation: IEvaluation;
    if (existingEval) {
      existingEval.criteriaScores = normalizedScores;
      existingEval.totalScore = computedTotal;
      existingEval.maxPossibleScore = rubric.totalMaxScore;
      existingEval.feedback = validated.feedback;
      existingEval.reviewDecision = validated.reviewDecision;
      existingEval.status = "final";
      existingEval.submittedAt = now;
      existingEval.rubricSnapshot = {
        version: rubric.version,
        source: rubric.source,
        criteria: rubric.criteria.map((c) => ({
          key: c.key,
          title: c.title,
          maxScore: c.maxScore,
          required: c.required,
        })),
      };
      existingEval.auditLogs.push({
        action: "final_submitted",
        by: judge._id,
        at: now,
        note: `Final evaluation submitted with status outcome '${validated.reviewDecision}'`,
      });
      evaluation = await existingEval.save();
    } else {
      evaluation = await Evaluation.create({
        submissionId: submission._id,
        opportunityId: submission.opportunityId,
        round: submission.round,
        judgeId: judge._id,
        criteriaScores: normalizedScores,
        totalScore: computedTotal,
        maxPossibleScore: rubric.totalMaxScore,
        feedback: validated.feedback,
        reviewDecision: validated.reviewDecision,
        status: "final",
        submittedAt: now,
        rubricSnapshot: {
          version: rubric.version,
          source: rubric.source,
          criteria: rubric.criteria.map((c) => ({
            key: c.key,
            title: c.title,
            maxScore: c.maxScore,
            required: c.required,
          })),
        },
        auditLogs: [
          {
            action: "final_submitted",
            by: judge._id,
            at: now,
            note: `Final evaluation submitted with status outcome '${validated.reviewDecision}'`,
          },
        ],
      });
    }

    // Update submission review status using existing approved Submission status values
    submission.status = validated.reviewDecision;
    if (validated.feedback) {
      submission.feedback = validated.feedback;
    }
    await submission.save();

    // Notify participant that their submission was evaluated
    await Notification.create({
      participantId: submission.participantId,
      type: "round",
      title: "Submission Evaluated by Jury",
      message: `Your deliverable for ${submission.opportunityTitle} (${submission.round}) has been evaluated. Review status: ${validated.reviewDecision}.`,
    });

    await triggerFeedbackReceivedEmails({
      teamId: submission.teamId,
      participantIds: [submission.participantId],
      teamName: submission.opportunityTitle,
      feedbackId: evaluation._id.toString(),
      reviewerName: judge.fullName,
      reviewerRole: "Jury Evaluator",
      categoryLabel: `Round Evaluation (${submission.round})`,
      ratingLabel: `${computedTotal} / ${rubric.totalMaxScore} (${validated.reviewDecision})`,
      comments:
        validated.feedback ||
        `Your deliverable for ${submission.opportunityTitle} (${submission.round}) received status: ${validated.reviewDecision}.`,
    });

    return sendSuccess(res, evaluation, "Final evaluation submitted and locked successfully", 201);
  } catch (err) {
    next(err);
  }
}

export async function getEvaluationHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const { search, eventId, status } = req.query;

    const query: any = { judgeId: judge._id };
    if (eventId && typeof eventId === "string" && eventId !== "all") {
      query.opportunityId = eventId;
    }
    if (status && typeof status === "string" && status !== "all") {
      query.status = status.toLowerCase();
    }

    const evaluations = await Evaluation.find(query).sort({ updatedAt: -1 });
    const oppIds = Array.from(new Set(evaluations.map((e) => e.opportunityId)));
    const subIds = evaluations.map((e) => e.submissionId);
    const [opportunities, submissions, rubrics] = await Promise.all([
      oppIds.length ? Opportunity.find({ _id: { $in: oppIds } }) : Promise.resolve([]),
      subIds.length ? Submission.find({ _id: { $in: subIds } }) : Promise.resolve([]),
      oppIds.length ? Rubric.find({ opportunityId: { $in: oppIds } }) : Promise.resolve([]),
    ]);
    const oppMap = new Map(opportunities.map((o) => [o._id, o]));
    const subMap = new Map(submissions.map((s) => [s._id.toString(), s]));
    const rubricMap = new Map(rubrics.map((r) => [`${r.opportunityId}::${r.round}`, r]));
    const submitterCtx = await resolveSubmitterContext(submissions);

    let history = evaluations.map((ev) => {
      const opp = oppMap.get(ev.opportunityId);
      const subIdStr = ev.submissionId.toString();
      const sub = subMap.get(subIdStr);
      const rubric = rubricMap.get(`${ev.opportunityId}::${ev.round}`) || null;
      const sanitizedSub = sub
        ? sanitizeSubmissionForJudge(sub, rubric, submitterCtx, ev)
        : null;
      return {
        id: ev._id.toString(),
        submissionId: subIdStr,
        submissionCode: formatSubmissionCode(subIdStr),
        teamName: sanitizedSub?.teamName || null,
        submitterLabel: sanitizedSub?.submitterLabel || null,
        opportunityId: ev.opportunityId,
        eventTitle: opp?.title || ev.opportunityId,
        round: ev.round,
        totalScore: ev.totalScore,
        maxPossibleScore: ev.maxPossibleScore,
        criteriaScores: ev.criteriaScores,
        feedback: ev.feedback,
        reviewDecision: ev.reviewDecision,
        status: ev.status,
        submittedAt: ev.submittedAt,
        updatedAt: ev.updatedAt,
        createdAt: ev.createdAt,
        auditLogs: ev.auditLogs,
      };
    });

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim().toLowerCase();
      history = history.filter(
        (h) =>
          h.submissionCode.toLowerCase().includes(q) ||
          h.eventTitle.toLowerCase().includes(q) ||
          h.round.toLowerCase().includes(q) ||
          (h.teamName && h.teamName.toLowerCase().includes(q)) ||
          (h.submitterLabel && h.submitterLabel.toLowerCase().includes(q)) ||
          h.feedback.toLowerCase().includes(q)
      );
    }

    return sendSuccess(res, history);
  } catch (err) {
    next(err);
  }
}

export async function getEvaluationById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const judge = req.participant!;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid evaluation ID format.", 400);
    }

    const evaluation = await Evaluation.findById(id);
    if (!evaluation) {
      return sendError(res, "Evaluation not found.", 404);
    }

    // Strict ownership check: judge cannot view or modify another judge's evaluation
    if (!evaluation.judgeId.equals(judge._id)) {
      return sendError(
        res,
        "Access denied: You are not authorized to view another judge's evaluation.",
        403
      );
    }

    const opp = await Opportunity.findById(evaluation.opportunityId);

    return sendSuccess(res, {
      ...evaluation.toObject(),
      id: evaluation._id.toString(),
      submissionCode: formatSubmissionCode(evaluation.submissionId.toString()),
      eventTitle: opp?.title || evaluation.opportunityId,
    });
  } catch (err) {
    next(err);
  }
}
