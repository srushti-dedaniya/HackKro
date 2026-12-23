import {
  AdminAuditLogItem,
  AdminOrganizationItem,
  ListingRequestItem,
  PaginationMeta,
  PartnershipInquiryItem,
  PartnershipInquiryStatus,
  PublicOrganization,
} from "@/types/week5";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

async function week5Fetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }

  return json.data !== undefined ? json.data : json;
}

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

export async function listPublicOrganizations(params?: {
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
}): Promise<{
  organizations: PublicOrganization[];
  categories: string[];
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.search) q.append("search", params.search);
  if (params?.category && params.category !== "all")
    q.append("category", params.category);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return week5Fetch(`/organizations${qs}`);
}

export async function getPublicOrganizationBySlug(
  slug: string
): Promise<PublicOrganization | null> {
  const res = await fetch(`${API_BASE}/organizations/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.data || null;
}

export async function submitListingRequest(payload: {
  organizationName: string;
  organizationType: string;
  description: string;
  website: string;
  logoUrl?: string;
  location?: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone?: string;
  submittedByName?: string;
}): Promise<{
  id: string;
  organizationName: string;
  status: string;
}> {
  return week5Fetch("/listing-requests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitPartnershipInquiry(payload: {
  organizationName: string;
  contactName: string;
  email: string;
  phone?: string;
  organizationType: string;
  partnershipInterest: string;
  message: string;
}): Promise<{
  id: string;
  organizationName: string;
  partnershipInterest: string;
  status: PartnershipInquiryStatus;
}> {
  return week5Fetch("/partnership-inquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ============================================================================
// ADMIN ENDPOINTS (Role-protected server-side)
// ============================================================================

export async function listAdminListingRequests(params?: {
  search?: string;
  status?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: ListingRequestItem[];
  counts: { all: number; pending: number; approved: number; rejected: number };
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.search) q.append("search", params.search);
  if (params?.status && params.status !== "all") q.append("status", params.status);
  if (params?.sort) q.append("sort", params.sort);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return week5Fetch(`/admin/listing-requests${qs}`, { cache: "no-store" });
}

export async function getAdminListingRequestDetail(
  id: string
): Promise<ListingRequestItem> {
  return week5Fetch(`/admin/listing-requests/${id}`, { cache: "no-store" });
}

export async function approveListingRequest(id: string): Promise<{
  request: {
    id: string;
    status: "approved";
    approvedOrganizationId: string;
    approvedOrganizationSlug: string;
  };
  organization: AdminOrganizationItem;
}> {
  return week5Fetch(`/admin/listing-requests/${id}/approve`, {
    method: "POST",
  });
}

export async function rejectListingRequest(
  id: string,
  rejectionReason: string
): Promise<{
  id: string;
  status: "rejected";
  rejectionReason: string;
}> {
  return week5Fetch(`/admin/listing-requests/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ rejectionReason }),
  });
}

export async function listAdminOrganizations(params?: {
  search?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: AdminOrganizationItem[];
  categories: string[];
  counts: { all: number; published: number; unpublished: number };
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.search) q.append("search", params.search);
  if (params?.category && params.category !== "all")
    q.append("category", params.category);
  if (params?.status && params.status !== "all") q.append("status", params.status);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return week5Fetch(`/admin/organizations${qs}`, { cache: "no-store" });
}

export async function getAdminOrganizationDetail(
  id: string
): Promise<AdminOrganizationItem> {
  return week5Fetch(`/admin/organizations/${id}`, { cache: "no-store" });
}

export async function updateAdminOrganization(
  id: string,
  payload: Partial<{
    isPublished: boolean;
    status: "approved" | "suspended";
    category: string;
    description: string;
    website: string;
    logoUrl: string;
    location: string;
  }>
): Promise<AdminOrganizationItem> {
  return week5Fetch(`/admin/organizations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listAdminInquiries(params?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: PartnershipInquiryItem[];
  counts: { all: number; NEW: number; CONTACTED: number; CLOSED: number };
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.search) q.append("search", params.search);
  if (params?.status && params.status !== "all") q.append("status", params.status);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return week5Fetch(`/admin/inquiries${qs}`, { cache: "no-store" });
}

export async function getAdminInquiryDetail(
  id: string
): Promise<PartnershipInquiryItem> {
  return week5Fetch(`/admin/inquiries/${id}`, { cache: "no-store" });
}

export async function updateAdminInquiryStatus(
  id: string,
  payload: {
    status: PartnershipInquiryStatus;
    adminNotes?: string;
  }
): Promise<PartnershipInquiryItem> {
  return week5Fetch(`/admin/inquiries/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listAdminAuditLogs(params?: {
  action?: string;
  entityType?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: AdminAuditLogItem[];
  pagination: PaginationMeta;
}> {
  const q = new URLSearchParams();
  if (params?.action && params.action !== "all") q.append("action", params.action);
  if (params?.entityType && params.entityType !== "all")
    q.append("entityType", params.entityType);
  if (params?.page) q.append("page", String(params.page));
  if (params?.limit) q.append("limit", String(params.limit));
  const qs = q.toString() ? `?${q.toString()}` : "";
  return week5Fetch(`/admin/audit-logs${qs}`, { cache: "no-store" });
}
