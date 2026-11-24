import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/profile.controller";
import { requireParticipantAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireParticipantAuth);

// Support both /participants and /participants/profile
router.get("/", getProfile);
router.get("/profile", getProfile);
router.put("/", updateProfile);
router.put("/profile", updateProfile);

export default router;
