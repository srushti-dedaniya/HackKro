import { Router } from "express";
import { getProfile, updateProfile, getMyAssignedTasks } from "../controllers/profile.controller";
import { requireParticipantAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireParticipantAuth);

// Support both /participants and /participants/profile
router.get("/", getProfile);
router.get("/profile", getProfile);
router.put("/", updateProfile);
router.put("/profile", updateProfile);
router.get("/assignments", getMyAssignedTasks);

export default router;
