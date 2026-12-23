import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db";
import { Organization } from "../src/models/organization.model";
import { OrganizationListingRequest } from "../src/models/organization-listing-request.model";
import { PartnershipInquiry } from "../src/models/partnership-inquiry.model";
import { AdminAuditLog } from "../src/models/admin-audit-log.model";

const BASE_URL = "http://localhost:5000/api/v1";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  return raw ? raw.split(";")[0] : "";
}

async function runWeek5Tests() {
  console.log("==========================================================");
  console.log("🧪 TESTING WEEK 5: ORGANIZATION DIRECTORY & PARTNER WITH US");
  console.log("==========================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` -> ${detail}` : ""}`);
      failed++;
    }
  }

  await connectDatabase();

  const ts = Date.now();
  const approvedOrgName = `TestApprovedOrg ${ts}`;
  const rejectedOrgName = `TestRejectedOrg ${ts}`;
  const inquiryOrgName = `TestPartnerOrg ${ts}`;

  let approvedReqId = "";
  let createdOrgId = "";
  let createdOrgSlug = "";
  let rejectedReqId = "";
  let createdInquiryId = "";

  try {
    // TEST 1: Public directory shows approved orgs & omits pending/private contact fields
    const pubListRes = await fetch(`${BASE_URL}/organizations`);
    const pubListJson: any = await pubListRes.json();
    const pubOrgs = pubListJson.data?.organizations || [];
    const hasSeededOrg = pubOrgs.some((o: any) => o.slug === "cloudscale-labs");
    const leaksContact = pubOrgs.some((o: any) => "contactEmail" in o || "contactPersonName" in o);
    const cacheHeader = pubListRes.headers.get("cache-control") || "";
    assert(
      pubListRes.status === 200 && hasSeededOrg && !leaksContact && cacheHeader.includes("public"),
      "1. Public directory returns approved orgs only without leaking private contactEmail & includes public cache header"
    );

    // TEST 2: Organization profile endpoint returns approved org and 404 for unknown/unapproved
    const profRes = await fetch(`${BASE_URL}/organizations/cloudscale-labs`);
    const profJson: any = await profRes.json();
    const missingProfRes = await fetch(`${BASE_URL}/organizations/non-existent-org-${ts}`);
    assert(
      profRes.status === 200 &&
        profJson.data?.name === "CloudScale Labs" &&
        !("contactEmail" in profJson.data) &&
        missingProfRes.status === 404,
      "2. Public profile loads approved org cleanly and returns HTTP 404 for missing/unapproved orgs"
    );

    // TEST 3: Public listing request submission -> saved as pending
    const createReqRes = await fetch(`${BASE_URL}/listing-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName: approvedOrgName,
        organizationType: "Startup",
        description: "Building next-gen hackathon benchmarking tooling for student builders across India.",
        website: "https://approved-test-org.example.com",
        logoUrl: "https://approved-test-org.example.com/logo.png",
        location: "Bengaluru, India",
        contactPersonName: "Asha Rao",
        contactEmail: `asha.${ts}@example.com`,
        contactPhone: "+91 98111 00001",
      }),
    });
    const createReqJson: any = await createReqRes.json();
    approvedReqId = createReqJson.data?.id || "";
    assert(
      createReqRes.status === 201 && createReqJson.data?.status === "pending" && Boolean(approvedReqId),
      "3a. Public listing request submitted & saved with initial status='pending'"
    );

    // Pending org must NOT appear in public directory yet
    const pubBeforeApprove = await fetch(`${BASE_URL}/organizations?search=${encodeURIComponent(approvedOrgName)}`);
    const pubBeforeJson: any = await pubBeforeApprove.json();
    assert(
      (pubBeforeJson.data?.organizations || []).length === 0,
      "3b. Pending listing request does NOT appear in public directory before approval"
    );

    // Admin login
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@hackkro.com",
        password: "AdminPass123!",
        role: "admin",
      }),
    });
    const adminLoginJson: any = await adminLoginRes.json();
    const adminCookie = extractCookie(adminLoginRes);
    assert(
      adminLoginRes.status === 200 && adminLoginJson.data?.participant?.role === "admin",
      "3c. Seeded Admin logs in securely (role='admin')"
    );

    // Verify Admin sees pending request
    const adminListRes = await fetch(
      `${BASE_URL}/admin/listing-requests?search=${encodeURIComponent(approvedOrgName)}`,
      { headers: { Cookie: adminCookie } }
    );
    const adminListJson: any = await adminListRes.json();
    const adminCacheHeader = adminListRes.headers.get("cache-control") || "";
    assert(
      adminListRes.status === 200 &&
        adminListJson.data?.items?.some((r: any) => r.id === approvedReqId) &&
        adminCacheHeader.includes("no-store"),
      "3d. Admin retrieves pending listing request with private no-store cache headers"
    );

    // TEST 4: Admin approves request -> org created, published, sitemap updated, audit logged, duplicate blocked
    const approveRes = await fetch(`${BASE_URL}/admin/listing-requests/${approvedReqId}/approve`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    const approveJson: any = await approveRes.json();
    createdOrgId = approveJson.data?.organization?.id || "";
    createdOrgSlug = approveJson.data?.organization?.slug || "";
    assert(
      approveRes.status === 200 &&
        approveJson.data?.request?.status === "approved" &&
        Boolean(createdOrgId) &&
        Boolean(createdOrgSlug),
      "4a. Admin approves listing request & publishes Organization record"
    );

    // Re-approving same request must fail with 409 Conflict
    const dupApproveRes = await fetch(`${BASE_URL}/admin/listing-requests/${approvedReqId}/approve`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    assert(
      dupApproveRes.status === 409,
      "4b. Duplicate approval attempt rejected (HTTP 409 Conflict)"
    );

    // Now approved org appears in public directory, profile, and sitemap!
    const pubAfterRes = await fetch(`${BASE_URL}/organizations/${createdOrgSlug}`);
    const sitemapRes = await fetch(`${BASE_URL}/organizations/sitemap`);
    const sitemapJson: any = await sitemapRes.json();
    const inSitemap = (sitemapJson.data?.organizations || []).some(
      (o: any) => o.slug === createdOrgSlug
    );
    assert(
      pubAfterRes.status === 200 && inSitemap,
      "4c. Approved organization immediately appears on public profile & sitemap API"
    );

    // Unpublish organization -> excluded from public directory & sitemap
    const unpubRes = await fetch(`${BASE_URL}/admin/organizations/${createdOrgId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ isPublished: false }),
    });
    const hiddenCheck = await fetch(`${BASE_URL}/organizations/${createdOrgSlug}`);
    const hiddenSitemap: any = await (await fetch(`${BASE_URL}/organizations/sitemap`)).json();
    const stillInSitemap = (hiddenSitemap.data?.organizations || []).some(
      (o: any) => o.slug === createdOrgSlug
    );
    assert(
      unpubRes.status === 200 && hiddenCheck.status === 404 && !stillInSitemap,
      "4d. Unpublishing organization hides it from public profile & sitemap"
    );

    // TEST 5: Listing request rejection requires reason & stays unpublished
    const createRejRes = await fetch(`${BASE_URL}/listing-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName: rejectedOrgName,
        organizationType: "NGO",
        description: "Community test listing used to validate mandatory admin rejection reason workflow.",
        website: "https://rejected-test-org.example.org",
        contactPersonName: "Rohan Das",
        contactEmail: `rohan.${ts}@example.org`,
      }),
    });
    const createRejJson: any = await createRejRes.json();
    rejectedReqId = createRejJson.data?.id || "";

    const emptyRejectRes = await fetch(`${BASE_URL}/admin/listing-requests/${rejectedReqId}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ rejectionReason: "" }),
    });
    assert(emptyRejectRes.status === 400, "5a. Rejection with empty reason rejected (HTTP 400)");

    const validRejectRes = await fetch(`${BASE_URL}/admin/listing-requests/${rejectedReqId}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ rejectionReason: "Website domain could not be verified." }),
    });
    const validRejectJson: any = await validRejectRes.json();
    const orgCreatedForRejected = await Organization.findOne({ name: rejectedOrgName }).lean();
    assert(
      validRejectRes.status === 200 &&
        validRejectJson.data?.status === "rejected" &&
        !orgCreatedForRejected,
      "5b. Rejection with valid reason persists & does NOT publish any organization"
    );

    // TEST 6: Partnership Inquiry public submission + admin read
    const inqCreateRes = await fetch(`${BASE_URL}/partnership-inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName: inquiryOrgName,
        contactName: "Nikhil Sen",
        email: `nikhil.${ts}@example.com`,
        phone: "+91 98200 11223",
        organizationType: "Enterprise",
        partnershipInterest: "Hackathon Sponsorship",
        message: "Interested in sponsoring our FinTech track and evaluating student teams.",
      }),
    });
    const inqCreateJson: any = await inqCreateRes.json();
    createdInquiryId = inqCreateJson.data?.id || "";
    assert(
      inqCreateRes.status === 201 && inqCreateJson.data?.status === "NEW" && Boolean(createdInquiryId),
      "6a. Partner With Us inquiry created with initial status='NEW'"
    );

    const adminInqRes = await fetch(`${BASE_URL}/admin/inquiries/${createdInquiryId}`, {
      headers: { Cookie: adminCookie },
    });
    const adminInqJson: any = await adminInqRes.json();
    assert(
      adminInqRes.status === 200 && adminInqJson.data?.email === `nikhil.${ts}@example.com`,
      "6b. Admin retrieves private partnership inquiry contact details"
    );

    // TEST 7: Inquiry Status Transitions (NEW -> CONTACTED -> CLOSED) & Audit Logs
    const toContacted = await fetch(`${BASE_URL}/admin/inquiries/${createdInquiryId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "CONTACTED", adminNotes: "Sent sponsorship deck." }),
    });
    const toClosed = await fetch(`${BASE_URL}/admin/inquiries/${createdInquiryId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "CLOSED", adminNotes: "Partnership finalized." }),
    });
    const toClosedJson: any = await toClosed.json();

    const auditLogsRes = await fetch(`${BASE_URL}/admin/audit-logs?limit=20`, {
      headers: { Cookie: adminCookie },
    });
    const auditLogsJson: any = await auditLogsRes.json();
    const logs = auditLogsJson.data?.items || [];
    const hasApproveAudit = logs.some(
      (l: any) => l.action === "LISTING_REQUEST_APPROVED" && l.entityId === approvedReqId
    );
    const hasRejectAudit = logs.some(
      (l: any) => l.action === "LISTING_REQUEST_REJECTED" && l.entityId === rejectedReqId
    );
    const hasOrgAudit = logs.some(
      (l: any) => l.action === "ORGANIZATION_UPDATED" && l.entityId === createdOrgId
    );
    const hasInqAudit = logs.some(
      (l: any) => l.action === "INQUIRY_STATUS_UPDATED" && l.entityId === createdInquiryId
    );
    assert(
      toContacted.status === 200 &&
        toClosed.status === 200 &&
        toClosedJson.data?.status === "CLOSED" &&
        hasApproveAudit &&
        hasRejectAudit &&
        hasOrgAudit &&
        hasInqAudit,
      "7. Inquiry transitions (NEW->CONTACTED->CLOSED) & server-side Audit Logs verified"
    );

    // TEST 8: Security Enforcement (Public + Non-Admin Roles Blocked)
    const unauthAdminReq = await fetch(`${BASE_URL}/admin/listing-requests`);
    const unauthApprove = await fetch(`${BASE_URL}/admin/listing-requests/${approvedReqId}/approve`, {
      method: "POST",
    });
    const unauthInq = await fetch(`${BASE_URL}/admin/inquiries/${createdInquiryId}`);
    const unauthOrg = await fetch(`${BASE_URL}/admin/organizations`);

    const pLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "aarav.sharma@example.com", password: "Password123!" }),
    });
    const pCookie = extractCookie(pLogin);
    const pToAdminInq = await fetch(`${BASE_URL}/admin/inquiries/${createdInquiryId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: pCookie },
      body: JSON.stringify({ status: "CLOSED" }),
    });
    const pToAdminOrg = await fetch(`${BASE_URL}/admin/organizations`, {
      headers: { Cookie: pCookie },
    });

    const mLogin = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mentor.anand@hackkro.com", password: "MentorPass123!" }),
    });
    const mCookie = extractCookie(mLogin);
    const mToAdminAudit = await fetch(`${BASE_URL}/admin/audit-logs`, {
      headers: { Cookie: mCookie },
    });

    const adminSignupBlock = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "admin",
        fullName: "Attacker Admin",
        email: `attacker.${ts}@example.com`,
        password: "Password123!",
        confirmPassword: "Password123!",
      }),
    });

    assert(
      unauthAdminReq.status === 401 &&
        unauthApprove.status === 401 &&
        unauthInq.status === 401 &&
        unauthOrg.status === 401 &&
        pToAdminInq.status === 403 &&
        pToAdminOrg.status === 403 &&
        mToAdminAudit.status === 403 &&
        adminSignupBlock.status === 400,
      "8. Security: unauthenticated (401), non-admin roles (403), and admin self-signup (400) strictly blocked"
    );
  } finally {
    // Cleanup dummy test records created during this run
    if (createdOrgId && mongoose.Types.ObjectId.isValid(createdOrgId)) {
      await Organization.deleteOne({ _id: createdOrgId });
    }
    if (approvedReqId && mongoose.Types.ObjectId.isValid(approvedReqId)) {
      await OrganizationListingRequest.deleteOne({ _id: approvedReqId });
    }
    if (rejectedReqId && mongoose.Types.ObjectId.isValid(rejectedReqId)) {
      await OrganizationListingRequest.deleteOne({ _id: rejectedReqId });
    }
    if (createdInquiryId && mongoose.Types.ObjectId.isValid(createdInquiryId)) {
      await PartnershipInquiry.deleteOne({ _id: createdInquiryId });
    }
    await AdminAuditLog.deleteMany({
      entityId: { $in: [approvedReqId, rejectedReqId, createdOrgId, createdInquiryId].filter(Boolean) },
    });
    await mongoose.disconnect();
  }

  console.log("\n==========================================================");
  console.log(`📊 WEEK 5 TESTS COMPLETE: ${passed} Passed, ${failed} Failed`);
  console.log("==========================================================");

  if (failed > 0) process.exit(1);
}

runWeek5Tests().catch((err) => {
  console.error("❌ Week 5 test runner error:", err);
  process.exit(1);
});
