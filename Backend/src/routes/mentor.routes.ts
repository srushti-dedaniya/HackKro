import { Router } from "express";
import { requireMentorAuth } from "../middleware/auth.middleware";
import {
  getMentorDashboard,
  getMentorProfile,
  updateMentorProfile,
  getAssignedTeams,
  getAssignedTeamDetail,
  updateTeamProgress,
  getMentorSessions,
  createMentorSession,
  updateMentorSession,
  cancelMentorSession,
  sendMentorSessionReminder,
  getMentorTaskAssignments,
  createMentorTaskAssignment,
  updateMentorTaskAssignment,
  cancelMentorTaskAssignment,
  getDoubtThreads,
  getTeamMessages,
  sendTeamMessage,
  getMentorFeedback,
  createMentorFeedback,
  getMentorAnalytics,
} from "../controllers/mentor.controller";

const router = Router();

// Strictly protect all Week 4 Mentor routes
router.use(requireMentorAuth);

// Feature 2: Dashboard Overview
router.get("/dashboard", getMentorDashboard);

// Feature 1: Mentor Profile & Availability
router.get("/profile", getMentorProfile);
router.put("/profile", updateMentorProfile);

// Feature 3 & 4: Assigned Teams & Progress Tracking
router.get("/teams", getAssignedTeams);
router.get("/teams/:teamId", getAssignedTeamDetail);
router.patch("/teams/:teamId/progress", updateTeamProgress);

// Feature 5: Session Scheduling
router.get("/sessions", getMentorSessions);
router.post("/sessions", createMentorSession);
router.put("/sessions/:id", updateMentorSession);
router.patch("/sessions/:id/cancel", cancelMentorSession);
router.post("/sessions/:id/remind", sendMentorSessionReminder);

// Task Assignments
router.get("/assignments", getMentorTaskAssignments);
router.post("/assignments", createMentorTaskAssignment);
router.put("/assignments/:id", updateMentorTaskAssignment);
router.patch("/assignments/:id/cancel", cancelMentorTaskAssignment);

// Feature 6: Doubt Resolution & Chat
router.get("/doubts", getDoubtThreads);
router.get("/doubts/:teamId", getTeamMessages);
router.post("/doubts/:teamId", sendTeamMessage);

// Feature 7: Feedback & Remarks
router.get("/feedback", getMentorFeedback);
router.post("/feedback", createMentorFeedback);

// Feature 8: Session History & Analytics
router.get("/analytics", getMentorAnalytics);

export default router;
