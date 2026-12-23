export type ListingRequestStatus = "pending" | "approved" | "rejected";
export type OrganizationApprovalStatus = "approved" | "suspended";
export type PartnershipInquiryStatus = "NEW" | "CONTACTED" | "CLOSED";

export interface PublicOrganization {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  website: string;
  logoUrl: string;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrganizationItem extends PublicOrganization {
  contactPersonName: string;
  contactEmail: string;
  status: OrganizationApprovalStatus;
  isPublished: boolean;
  sourceRequestId: string;
  approvedAt?: string;
}

export interface ListingRequestItem {
  id: string;
  organizationName: string;
  organizationType: string;
  description: string;
  website: string;
  logoUrl: string;
  location: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  submittedByName: string;
  status: ListingRequestStatus;
  rejectionReason: string;
  reviewedAt?: string;
  approvedOrganizationId: string;
  approvedOrganizationSlug: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnershipInquiryItem {
  id: string;
  organizationName: string;
  contactName: string;
  email: string;
  phone: string;
  organizationType: string;
  partnershipInterest: string;
  message: string;
  status: PartnershipInquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  adminId: string;
  adminEmail: string;
  adminName: string;
  action:
    | "LISTING_REQUEST_APPROVED"
    | "LISTING_REQUEST_REJECTED"
    | "ORGANIZATION_UPDATED"
    | "INQUIRY_STATUS_UPDATED";
  entityType: "listing_request" | "organization" | "partnership_inquiry";
  entityId: string;
  previousState: Record<string, any>;
  newState: Record<string, any>;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
