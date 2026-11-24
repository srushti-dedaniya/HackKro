import { Router } from "express";
import {
  createSubmission,
  getMySubmissions,
  getSubmissionById,
} from "../controllers/submission.controller";
import { requireParticipantAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireParticipantAuth);
router.post("/", createSubmission);
router.get("/my", getMySubmissions);
router.get("/:id", getSubmissionById);

export default router;
