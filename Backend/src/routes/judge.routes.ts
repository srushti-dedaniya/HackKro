import { Router } from "express";
import { requireJudgeAuth } from "../middleware/auth.middleware";
import {
  getJudgeDashboard,
  getAssignedEvents,
  getAssignedSubmissions,
  getJudgeSubmissionDetail,
  saveDraftEvaluation,
  submitFinalEvaluation,
  getEvaluationHistory,
  getEvaluationById,
} from "../controllers/judge.controller";

const router = Router();

// All Judge routes require verified session with role === "judge"
router.use(requireJudgeAuth);

router.get("/dashboard", getJudgeDashboard);
router.get("/events", getAssignedEvents);
router.get("/submissions", getAssignedSubmissions);
router.get("/submissions/:id", getJudgeSubmissionDetail);
router.post("/evaluations/draft", saveDraftEvaluation);
router.post("/evaluations/submit", submitFinalEvaluation);
router.get("/evaluations/history", getEvaluationHistory);
router.get("/evaluations/:id", getEvaluationById);

export default router;
