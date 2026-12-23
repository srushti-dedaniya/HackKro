import { Router } from "express";
import { requireAdminAuth } from "../middleware/auth.middleware";
import {
  getAdminNotificationSummary,
  listAdminEmailLogs,
  getAdminEmailLogDetail,
  listAdminAnnouncements,
  createAdminAnnouncement,
  adminAssignMentorToTeam,
  adminCreateSession,
  adminCreateTaskAssignment,
  adminUpdateTaskAssignment,
  getAdminNotificationOptions,
} from "../controllers/admin-notifications.controller";

const router = Router();

// Strictly protect ALL Admin Notification routes
router.use(requireAdminAuth);

router.get("/summary", getAdminNotificationSummary);
router.get("/logs", listAdminEmailLogs);
router.get("/logs/:id", getAdminEmailLogDetail);
router.get("/options", getAdminNotificationOptions);

router.get("/announcements", listAdminAnnouncements);
router.post("/announcements", createAdminAnnouncement);

router.post("/mentor-assignments", adminAssignMentorToTeam);
router.post("/sessions", adminCreateSession);
router.post("/assignments", adminCreateTaskAssignment);
router.patch("/assignments/:id", adminUpdateTaskAssignment);

export default router;
