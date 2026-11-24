import { Router } from "express";
import {
  registerForOpportunity,
  getMyRegistrations,
  getRegistrationById,
  cancelRegistration,
} from "../controllers/registration.controller";
import { requireParticipantAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireParticipantAuth);
router.post("/", registerForOpportunity);
router.get("/my", getMyRegistrations);
router.get("/:id", getRegistrationById);
router.patch("/:id/cancel", cancelRegistration);

export default router;
