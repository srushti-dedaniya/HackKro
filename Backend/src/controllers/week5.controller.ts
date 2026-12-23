import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { Organization } from "../models/organization.model";
import { OrganizationListingRequest } from "../models/organization-listing-request.model";
import { PartnershipInquiry } from "../models/partnership-inquiry.model";
import {
  AdminAuditAction,
  AdminAuditEntityType,
  AdminAuditLog,
} from "../models/admin-audit-log.model";
import { sendSuccess, sendError } from "../utils/response";
import {
  createListingRequestSchema,
  rejectListingRequestSchema,
  updateAdminOrganizationSchema,
  createPartnershipInquirySchema,
  updateInquiryStatusSchema,
} from "../validators/week5.validator";

function setNoStoreHeaders(res: Response) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
}

function setPublicCacheHeaders(res: Response) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
}

function slugifyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "organization";
}

async function generateUniqueOrgSlug(name: string): Promise<string> {
  const base = slugifyName(name);
  let candidate = base;
  let suffix = 2;
  while (await Organization.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function writeAuditLog(params: {
  admin: NonNullable<AuthenticatedRequest["participant"]>;
  action: AdminAuditAction;
  entityType: AdminAuditEntityType;
  entityId: string;
  previousState?: Record<string, any>;
  newState?: Record<string, any>;
  metadata?: Record<string, any>;
}) {
  await AdminAuditLog.create({
    adminId: params.admin._id,
    adminEmail: params.admin.email,
    adminName: params.admin.fullName,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    previousState: params.previousState || {},
    newState: params.newState || {},
    metadata: params.metadata || {},
  });
}

function toPublicOrganization(org: any) {
  return {
    id: org._id.toString(),
    name: org.name,
    slug: org.slug,
    category: org.category,
    description: org.description,
    website: org.website,
    logoUrl: org.logoUrl,
    location: org.location,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
  };
}

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

export async function listPublicOrganizations(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    setPublicCacheHeaders(res);

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "all").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const query: any = { status: "approved", isPublished: true };
    if (category && category !== "all") {
      query.category = category;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      query.$or = [{ name: rx }, { description: rx }, { category: rx }, { location: rx }];
    }

    const [total, docs, categories] = await Promise.all([
      Organization.countDocuments(query),
      Organization.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Organization.distinct("category", { status: "approved", isPublished: true }),
    ]);

    return sendSuccess(res, {
      organizations: docs.map(toPublicOrganization),
      categories: categories.sort(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicOrganizationSitemap(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    setPublicCacheHeaders(res);
    const docs = await Organization.find(
      { status: "approved", isPublished: true },
      "slug updatedAt"
    )
      .sort({ updatedAt: -1 })
      .lean();

    return sendSuccess(res, {
      organizations: docs.map((d) => ({
        slug: d.slug,
        updatedAt: d.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicOrganizationBySlug(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    setPublicCacheHeaders(res);
    const slug = String(req.params.slug || "").toLowerCase().trim();
    if (!slug) {
      return sendError(res, "Organization slug is required", 400);
    }

    const org = await Organization.findOne({
      slug,
      status: "approved",
      isPublished: true,
    }).lean();

    if (!org) {
      return sendError(res, "Organization not found", 404);
    }

    return sendSuccess(res, toPublicOrganization(org));
  } catch (err) {
    next(err);
  }
}

export async function submitListingRequest(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const validated = createListingRequestSchema.parse(req.body);

    const existingDuplicate = await OrganizationListingRequest.findOne({
      organizationName: new RegExp(`^${escapeRegex(validated.organizationName)}$`, "i"),
      contactEmail: validated.contactEmail,
      status: { $in: ["pending", "approved"] },
    }).lean();

    if (existingDuplicate) {
      return sendError(
        res,
        "A listing request for this organization and email is already pending or approved.",
        409
      );
    }

    const created = await OrganizationListingRequest.create({
      organizationName: validated.organizationName,
      organizationType: validated.organizationType,
      description: validated.description,
      website: validated.website,
      logoUrl: validated.logoUrl,
      location: validated.location,
      contactPersonName: validated.contactPersonName,
      contactEmail: validated.contactEmail,
      contactPhone: validated.contactPhone,
      submittedByName: validated.submittedByName || validated.contactPersonName,
      status: "pending",
    });

    return sendSuccess(
      res,
      {
        id: created._id.toString(),
        organizationName: created.organizationName,
        organizationType: created.organizationType,
        status: created.status,
        createdAt: created.createdAt,
      },
      "Organization listing request submitted for admin review.",
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function submitPartnershipInquiry(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const validated = createPartnershipInquirySchema.parse(req.body);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const duplicate = await PartnershipInquiry.findOne({
      organizationName: new RegExp(`^${escapeRegex(validated.organizationName)}$`, "i"),
      email: validated.email,
      partnershipInterest: validated.partnershipInterest,
      createdAt: { $gte: since },
    }).lean();

    if (duplicate) {
      return sendError(
        res,
        "A partnership inquiry with these details was already submitted recently.",
        409
      );
    }

    const created = await PartnershipInquiry.create({
      organizationName: validated.organizationName,
      contactName: validated.contactName,
      email: validated.email,
      phone: validated.phone,
      organizationType: validated.organizationType,
      partnershipInterest: validated.partnershipInterest,
      message: validated.message,
      status: "NEW",
    });

    return sendSuccess(
      res,
      {
        id: created._id.toString(),
        organizationName: created.organizationName,
        partnershipInterest: created.partnershipInterest,
        status: created.status,
        createdAt: created.createdAt,
      },
      "Thank you! Your partnership inquiry has been received.",
      201
    );
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// ADMIN ENDPOINTS (Strictly Protected by requireAdminAuth + private no-store)
// ============================================================================

export async function listAdminListingRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "all").trim();
    const sortParam = String(req.query.sort || "newest").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const query: any = {};
    if (status && status !== "all") {
      query.status = status;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { organizationName: rx },
        { organizationType: rx },
        { contactPersonName: rx },
        { contactEmail: rx },
        { submittedByName: rx },
      ];
    }

    const sortSpec: any =
      sortParam === "oldest"
        ? { createdAt: 1 }
        : sortParam === "name"
        ? { organizationName: 1 }
        : { createdAt: -1 };

    const [total, items, pendingCount, approvedCount, rejectedCount, totalAll] =
      await Promise.all([
        OrganizationListingRequest.countDocuments(query),
        OrganizationListingRequest.find(query)
          .sort(sortSpec)
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        OrganizationListingRequest.countDocuments({ status: "pending" }),
        OrganizationListingRequest.countDocuments({ status: "approved" }),
        OrganizationListingRequest.countDocuments({ status: "rejected" }),
        OrganizationListingRequest.countDocuments({}),
      ]);

    return sendSuccess(res, {
      items: items.map((r) => ({
        id: r._id.toString(),
        organizationName: r.organizationName,
        organizationType: r.organizationType,
        description: r.description,
        website: r.website,
        logoUrl: r.logoUrl,
        location: r.location,
        contactPersonName: r.contactPersonName,
        contactEmail: r.contactEmail,
        contactPhone: r.contactPhone,
        submittedByName: r.submittedByName || r.contactPersonName,
        status: r.status,
        rejectionReason: r.rejectionReason,
        reviewedAt: r.reviewedAt,
        approvedOrganizationId: r.approvedOrganizationId?.toString() || "",
        approvedOrganizationSlug: r.approvedOrganizationSlug || "",
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
      counts: {
        all: totalAll,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminListingRequestDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid listing request identifier", 400);
    }

    const r = await OrganizationListingRequest.findById(id).lean();
    if (!r) {
      return sendError(res, "Listing request not found", 404);
    }

    return sendSuccess(res, {
      id: r._id.toString(),
      organizationName: r.organizationName,
      organizationType: r.organizationType,
      description: r.description,
      website: r.website,
      logoUrl: r.logoUrl,
      location: r.location,
      contactPersonName: r.contactPersonName,
      contactEmail: r.contactEmail,
      contactPhone: r.contactPhone,
      submittedByName: r.submittedByName || r.contactPersonName,
      status: r.status,
      rejectionReason: r.rejectionReason,
      reviewedAt: r.reviewedAt,
      approvedOrganizationId: r.approvedOrganizationId?.toString() || "",
      approvedOrganizationSlug: r.approvedOrganizationSlug || "",
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function approveListingRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid listing request identifier", 400);
    }

    const requestDoc = await OrganizationListingRequest.findById(id);
    if (!requestDoc) {
      return sendError(res, "Listing request not found", 404);
    }

    if (requestDoc.status === "approved") {
      return sendError(
        res,
        "This listing request has already been approved.",
        409
      );
    }

    if (requestDoc.status === "rejected") {
      return sendError(
        res,
        "A rejected listing request cannot be approved directly.",
        400
      );
    }

    const existingOrgByRequest = await Organization.findOne({
      sourceRequestId: requestDoc._id,
    }).lean();
    if (existingOrgByRequest) {
      return sendError(
        res,
        "An organization record already exists for this listing request.",
        409
      );
    }

    const existingOrgByName = await Organization.findOne({
      name: new RegExp(`^${escapeRegex(requestDoc.organizationName)}$`, "i"),
    }).lean();
    if (existingOrgByName) {
      return sendError(
        res,
        `An organization named "${requestDoc.organizationName}" already exists in the directory.`,
        409
      );
    }

    const slug = await generateUniqueOrgSlug(requestDoc.organizationName);
    const organization = await Organization.create({
      name: requestDoc.organizationName,
      slug,
      category: requestDoc.organizationType,
      description: requestDoc.description,
      website: requestDoc.website,
      logoUrl: requestDoc.logoUrl,
      location: requestDoc.location,
      contactEmail: requestDoc.contactEmail,
      contactPersonName: requestDoc.contactPersonName,
      status: "approved",
      isPublished: true,
      sourceRequestId: requestDoc._id,
      approvedBy: admin._id,
      approvedAt: new Date(),
    });

    const previousState = { status: requestDoc.status };
    requestDoc.status = "approved";
    requestDoc.rejectionReason = "";
    requestDoc.reviewedBy = admin._id as mongoose.Types.ObjectId;
    requestDoc.reviewedAt = new Date();
    requestDoc.approvedOrganizationId = organization._id as mongoose.Types.ObjectId;
    requestDoc.approvedOrganizationSlug = organization.slug;
    await requestDoc.save();

    await writeAuditLog({
      admin,
      action: "LISTING_REQUEST_APPROVED",
      entityType: "listing_request",
      entityId: requestDoc._id.toString(),
      previousState,
      newState: {
        status: "approved",
        approvedOrganizationId: organization._id.toString(),
        approvedOrganizationSlug: organization.slug,
      },
      metadata: {
        organizationName: organization.name,
        organizationCategory: organization.category,
      },
    });

    return sendSuccess(
      res,
      {
        request: {
          id: requestDoc._id.toString(),
          status: requestDoc.status,
          reviewedAt: requestDoc.reviewedAt,
          approvedOrganizationId: organization._id.toString(),
          approvedOrganizationSlug: organization.slug,
        },
        organization: {
          id: organization._id.toString(),
          name: organization.name,
          slug: organization.slug,
          category: organization.category,
          status: organization.status,
          isPublished: organization.isPublished,
        },
      },
      "Listing request approved and organization published."
    );
  } catch (err) {
    next(err);
  }
}

export async function rejectListingRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid listing request identifier", 400);
    }

    const validated = rejectListingRequestSchema.parse(req.body);
    const requestDoc = await OrganizationListingRequest.findById(id);
    if (!requestDoc) {
      return sendError(res, "Listing request not found", 404);
    }

    if (requestDoc.status === "approved") {
      return sendError(res, "An approved listing request cannot be rejected.", 409);
    }
    if (requestDoc.status === "rejected") {
      return sendError(res, "This listing request has already been rejected.", 409);
    }

    const previousState = { status: requestDoc.status };
    requestDoc.status = "rejected";
    requestDoc.rejectionReason = validated.rejectionReason;
    requestDoc.reviewedBy = admin._id as mongoose.Types.ObjectId;
    requestDoc.reviewedAt = new Date();
    await requestDoc.save();

    await writeAuditLog({
      admin,
      action: "LISTING_REQUEST_REJECTED",
      entityType: "listing_request",
      entityId: requestDoc._id.toString(),
      previousState,
      newState: {
        status: "rejected",
        rejectionReason: validated.rejectionReason,
      },
      metadata: {
        organizationName: requestDoc.organizationName,
      },
    });

    return sendSuccess(
      res,
      {
        id: requestDoc._id.toString(),
        status: requestDoc.status,
        rejectionReason: requestDoc.rejectionReason,
        reviewedAt: requestDoc.reviewedAt,
      },
      "Listing request rejected."
    );
  } catch (err) {
    next(err);
  }
}

export async function listAdminOrganizations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "all").trim();
    const status = String(req.query.status || "all").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const query: any = {};
    if (category && category !== "all") {
      query.category = category;
    }
    if (status === "published") {
      query.status = "approved";
      query.isPublished = true;
    } else if (status === "unpublished") {
      query.isPublished = false;
    } else if (status === "suspended") {
      query.status = "suspended";
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { name: rx },
        { category: rx },
        { website: rx },
        { location: rx },
        { contactEmail: rx },
      ];
    }

    const [total, items, categories, publishedCount, unpublishedCount, totalAll] =
      await Promise.all([
        Organization.countDocuments(query),
        Organization.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Organization.distinct("category"),
        Organization.countDocuments({ status: "approved", isPublished: true }),
        Organization.countDocuments({
          $or: [{ isPublished: false }, { status: "suspended" }],
        }),
        Organization.countDocuments({}),
      ]);

    return sendSuccess(res, {
      items: items.map((o) => ({
        id: o._id.toString(),
        name: o.name,
        slug: o.slug,
        category: o.category,
        description: o.description,
        website: o.website,
        logoUrl: o.logoUrl,
        location: o.location,
        contactPersonName: o.contactPersonName,
        contactEmail: o.contactEmail,
        status: o.status,
        isPublished: o.isPublished,
        sourceRequestId: o.sourceRequestId?.toString() || "",
        approvedAt: o.approvedAt,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      })),
      categories: categories.sort(),
      counts: {
        all: totalAll,
        published: publishedCount,
        unpublished: unpublishedCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminOrganizationDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid organization identifier", 400);
    }

    const o = await Organization.findById(id).lean();
    if (!o) {
      return sendError(res, "Organization not found", 404);
    }

    return sendSuccess(res, {
      id: o._id.toString(),
      name: o.name,
      slug: o.slug,
      category: o.category,
      description: o.description,
      website: o.website,
      logoUrl: o.logoUrl,
      location: o.location,
      contactPersonName: o.contactPersonName,
      contactEmail: o.contactEmail,
      status: o.status,
      isPublished: o.isPublished,
      sourceRequestId: o.sourceRequestId?.toString() || "",
      approvedAt: o.approvedAt,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminOrganization(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid organization identifier", 400);
    }

    const validated = updateAdminOrganizationSchema.parse(req.body);
    const org = await Organization.findById(id);
    if (!org) {
      return sendError(res, "Organization not found", 404);
    }

    const previousState = {
      status: org.status,
      isPublished: org.isPublished,
      category: org.category,
    };

    if (validated.isPublished !== undefined) org.isPublished = validated.isPublished;
    if (validated.status !== undefined) org.status = validated.status;
    if (validated.category !== undefined) org.category = validated.category;
    if (validated.description !== undefined) org.description = validated.description;
    if (validated.website !== undefined) org.website = validated.website;
    if (validated.logoUrl !== undefined) org.logoUrl = validated.logoUrl;
    if (validated.location !== undefined) org.location = validated.location;

    await org.save();

    await writeAuditLog({
      admin,
      action: "ORGANIZATION_UPDATED",
      entityType: "organization",
      entityId: org._id.toString(),
      previousState,
      newState: {
        status: org.status,
        isPublished: org.isPublished,
        category: org.category,
      },
      metadata: {
        organizationName: org.name,
        slug: org.slug,
      },
    });

    return sendSuccess(
      res,
      {
        id: org._id.toString(),
        name: org.name,
        slug: org.slug,
        category: org.category,
        status: org.status,
        isPublished: org.isPublished,
        updatedAt: org.updatedAt,
      },
      "Organization updated successfully."
    );
  } catch (err) {
    next(err);
  }
}

export async function listAdminPartnershipInquiries(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "all").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const query: any = {};
    if (status && status !== "all") {
      query.status = status;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { organizationName: rx },
        { contactName: rx },
        { email: rx },
        { partnershipInterest: rx },
      ];
    }

    const [total, items, newCount, contactedCount, closedCount, totalAll] =
      await Promise.all([
        PartnershipInquiry.countDocuments(query),
        PartnershipInquiry.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PartnershipInquiry.countDocuments({ status: "NEW" }),
        PartnershipInquiry.countDocuments({ status: "CONTACTED" }),
        PartnershipInquiry.countDocuments({ status: "CLOSED" }),
        PartnershipInquiry.countDocuments({}),
      ]);

    return sendSuccess(res, {
      items: items.map((inq) => ({
        id: inq._id.toString(),
        organizationName: inq.organizationName,
        contactName: inq.contactName,
        email: inq.email,
        phone: inq.phone,
        organizationType: inq.organizationType,
        partnershipInterest: inq.partnershipInterest,
        message: inq.message,
        status: inq.status,
        adminNotes: inq.adminNotes,
        createdAt: inq.createdAt,
        updatedAt: inq.updatedAt,
      })),
      counts: {
        all: totalAll,
        NEW: newCount,
        CONTACTED: contactedCount,
        CLOSED: closedCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminPartnershipInquiryDetail(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid inquiry identifier", 400);
    }

    const inq = await PartnershipInquiry.findById(id).lean();
    if (!inq) {
      return sendError(res, "Partnership inquiry not found", 404);
    }

    return sendSuccess(res, {
      id: inq._id.toString(),
      organizationName: inq.organizationName,
      contactName: inq.contactName,
      email: inq.email,
      phone: inq.phone,
      organizationType: inq.organizationType,
      partnershipInterest: inq.partnershipInterest,
      message: inq.message,
      status: inq.status,
      adminNotes: inq.adminNotes,
      createdAt: inq.createdAt,
      updatedAt: inq.updatedAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminPartnershipInquiryStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);
    const admin = req.participant!;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, "Invalid inquiry identifier", 400);
    }

    const validated = updateInquiryStatusSchema.parse(req.body);
    const inq = await PartnershipInquiry.findById(id);
    if (!inq) {
      return sendError(res, "Partnership inquiry not found", 404);
    }

    const previousState = {
      status: inq.status,
      adminNotes: inq.adminNotes,
    };

    inq.status = validated.status;
    if (validated.adminNotes !== undefined) {
      inq.adminNotes = validated.adminNotes;
    }
    inq.updatedBy = admin._id as mongoose.Types.ObjectId;
    await inq.save();

    await writeAuditLog({
      admin,
      action: "INQUIRY_STATUS_UPDATED",
      entityType: "partnership_inquiry",
      entityId: inq._id.toString(),
      previousState,
      newState: {
        status: inq.status,
        adminNotes: inq.adminNotes,
      },
      metadata: {
        organizationName: inq.organizationName,
        contactName: inq.contactName,
      },
    });

    return sendSuccess(
      res,
      {
        id: inq._id.toString(),
        organizationName: inq.organizationName,
        status: inq.status,
        adminNotes: inq.adminNotes,
        updatedAt: inq.updatedAt,
      },
      `Inquiry status updated to ${inq.status}.`
    );
  } catch (err) {
    next(err);
  }
}

export async function listAdminAuditLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    setNoStoreHeaders(res);

    const action = String(req.query.action || "all").trim();
    const entityType = String(req.query.entityType || "all").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const query: any = {};
    if (action && action !== "all") query.action = action;
    if (entityType && entityType !== "all") query.entityType = entityType;

    const [total, items] = await Promise.all([
      AdminAuditLog.countDocuments(query),
      AdminAuditLog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return sendSuccess(res, {
      items: items.map((log) => ({
        id: log._id.toString(),
        adminId: log.adminId.toString(),
        adminEmail: log.adminEmail,
        adminName: log.adminName,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        previousState: log.previousState,
        newState: log.newState,
        metadata: log.metadata,
        createdAt: log.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}
