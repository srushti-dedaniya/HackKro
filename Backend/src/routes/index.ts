import { Router } from "express";
import authRoutes from "./auth.routes";
import profileRoutes from "./profile.routes";
import opportunityRoutes from "./opportunity.routes";
import registrationRoutes from "./registration.routes";
import teamRoutes from "./team.routes";
import submissionRoutes from "./submission.routes";
import notificationRoutes from "./notification.routes";
import judgeRoutes from "./judge.routes";
import placementRoutes from "./placement.routes";
import mentorRoutes from "./mentor.routes";
import week5PublicRoutes from "./week5.public.routes";
import week5AdminRoutes from "./week5.admin.routes";
import adminNotificationsRoutes from "./admin-notifications.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/participants", profileRoutes);
router.use("/opportunities", opportunityRoutes);
router.use("/registrations", registrationRoutes);
router.use("/teams", teamRoutes);
router.use("/submissions", submissionRoutes);
router.use("/notifications", notificationRoutes);
router.use("/judge", judgeRoutes);
router.use("/placement", placementRoutes);
router.use("/mentor", mentorRoutes);
router.use("/admin/notifications", adminNotificationsRoutes);
router.use("/admin", week5AdminRoutes);
router.use("/", week5PublicRoutes);

export default router;
