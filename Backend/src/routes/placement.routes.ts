import { Router } from "express";
import { requirePlacementOfficerAuth } from "../middleware/auth.middleware";
import {
  getPlacementDashboard,
  listDrives,
  getDriveById,
  createDrive,
  updateDrive,
  closeDrive,
  deleteDrive,
  listApplications,
  createApplication,
  updateApplicationStatus,
  discoverStudents,
  getStudentDetail,
  getPlacementReports,
  exportPlacementCsv,
} from "../controllers/placement.controller";

const router = Router();

// Strictly protected Placement Officer endpoints
router.use(requirePlacementOfficerAuth);

// Module 1: Dashboard Overview
router.get("/dashboard", getPlacementDashboard);

// Module 2: Placement Drive CRUD
router.get("/drives", listDrives);
router.get("/drives/:id", getDriveById);
router.post("/drives", createDrive);
router.put("/drives/:id", updateDrive);
router.patch("/drives/:id/close", closeDrive);
router.delete("/drives/:id", deleteDrive);

// Module 3: Application Tracking
router.get("/applications", listApplications);
router.post("/applications", createApplication);
router.patch("/applications/:id/status", updateApplicationStatus);

// Module 4: Candidate Discovery
router.get("/students", discoverStudents);
router.get("/students/:id", getStudentDetail);

// Module 5: Reports & CSV Export
router.get("/reports", getPlacementReports);
router.get("/reports/export", exportPlacementCsv);

export default router;
