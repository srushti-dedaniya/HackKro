import { Router } from "express";
import {
  createTeam,
  getMyTeams,
  getTeamById,
  joinTeam,
  getMyInvitations,
  respondToInvitation,
} from "../controllers/team.controller";
import { requireParticipantAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireParticipantAuth);
router.post("/", createTeam);
router.get("/my", getMyTeams);
router.post("/join", joinTeam);
router.get("/invitations/my", getMyInvitations);
router.patch("/invitations/:id", respondToInvitation);
router.get("/:id", getTeamById);

export default router;
