import { Router } from "express";
import { requireAdminAuth } from "../middleware/auth.middleware";
import {
  listAdminListingRequests,
  getAdminListingRequestDetail,
  approveListingRequest,
  rejectListingRequest,
  listAdminOrganizations,
  getAdminOrganizationDetail,
  updateAdminOrganization,
  listAdminPartnershipInquiries,
  getAdminPartnershipInquiryDetail,
  updateAdminPartnershipInquiryStatus,
  listAdminAuditLogs,
} from "../controllers/week5.controller";

const router = Router();

// Strictly protect ALL Admin routes on the server
router.use(requireAdminAuth);

// Phase 1: Organization Listing Requests
router.get("/listing-requests", listAdminListingRequests);
router.get("/listing-requests/:id", getAdminListingRequestDetail);
router.post("/listing-requests/:id/approve", approveListingRequest);
router.post("/listing-requests/:id/reject", rejectListingRequest);

// Phase 2: Organization Management
router.get("/organizations", listAdminOrganizations);
router.get("/organizations/:id", getAdminOrganizationDetail);
router.patch("/organizations/:id", updateAdminOrganization);

// Phase 3: Partnership Inquiries
router.get("/inquiries", listAdminPartnershipInquiries);
router.get("/inquiries/:id", getAdminPartnershipInquiryDetail);
router.patch("/inquiries/:id/status", updateAdminPartnershipInquiryStatus);

// Phase 4: Immutable Admin Audit Logs
router.get("/audit-logs", listAdminAuditLogs);

export default router;
