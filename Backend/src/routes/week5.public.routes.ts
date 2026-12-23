import { Router } from "express";
import {
  listPublicOrganizations,
  getPublicOrganizationSitemap,
  getPublicOrganizationBySlug,
  submitListingRequest,
  submitPartnershipInquiry,
} from "../controllers/week5.controller";

const router = Router();

// Public Organization Directory & SEO Sitemap
router.get("/organizations", listPublicOrganizations);
router.get("/organizations/sitemap", getPublicOrganizationSitemap);
router.get("/organizations/:slug", getPublicOrganizationBySlug);

// Public Submission Endpoints
router.post("/listing-requests", submitListingRequest);
router.post("/partnership-inquiries", submitPartnershipInquiry);

export default router;
