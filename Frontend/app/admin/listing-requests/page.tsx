"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Eye,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DetailDrawer } from "@/components/common/DetailDrawer";
import {
  listAdminListingRequests,
  getAdminListingRequestDetail,
  approveListingRequest,
  rejectListingRequest,
} from "@/lib/week5/api";
import { ListingRequestItem, PaginationMeta } from "@/types/week5";
import { toast } from "sonner";

function statusBadgeVariant(status: string) {
  if (status === "approved") return "success";
  if (status === "rejected") return "destructive";
  return "warning";
}

export default function AdminListingRequestsPage() {
  const [items, setItems] = React.useState<ListingRequestItem[]>([]);
  const [counts, setCounts] = React.useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sortOrder, setSortOrder] = React.useState("newest");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  // Detail Drawer
  const [selectedRequest, setSelectedRequest] = React.useState<ListingRequestItem | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [loadingDetail, setLoadingDetail] = React.useState(false);

  // Approve Confirmation Dialog
  const [approveDialogOpen, setApproveDialogOpen] = React.useState(false);
  const [approving, setApproving] = React.useState(false);

  // Reject Dialog (with mandatory reason + confirmation)
  const [rejectDialogOpen, setRejectDialogOpen] = React.useState(false);
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [rejectConfirmChecked, setRejectConfirmChecked] = React.useState(false);
  const [rejectError, setRejectError] = React.useState("");
  const [rejecting, setRejecting] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadRequests = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await listAdminListingRequests({
        search: debouncedSearch,
        status: statusFilter,
        sort: sortOrder,
        page,
        limit: 10,
      });
      setItems(res.items);
      setCounts(res.counts);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err?.message || "Failed to load organization listing requests.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sortOrder, page]);

  React.useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleOpenDetail = async (reqItem: ListingRequestItem) => {
    setSelectedRequest(reqItem);
    setDrawerOpen(true);
    setLoadingDetail(true);
    try {
      const fresh = await getAdminListingRequestDetail(reqItem.id);
      setSelectedRequest(fresh);
    } catch {
      // retain table item if detail fetch fails transiently
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedRequest) return;
    setApproving(true);
    try {
      await approveListingRequest(selectedRequest.id);
      toast.success(
        `${selectedRequest.organizationName} approved and published to directory!`
      );
      setApproveDialogOpen(false);
      await loadRequests();
      const updated = await getAdminListingRequestDetail(selectedRequest.id);
      setSelectedRequest(updated);
    } catch (err: any) {
      toast.error(err?.message || "Approval failed.");
    } finally {
      setApproving(false);
    }
  };

  const openRejectModal = () => {
    setRejectionReason("");
    setRejectConfirmChecked(false);
    setRejectError("");
    setRejectDialogOpen(true);
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    setRejectError("");

    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setRejectError("Rejection reason is required.");
      return;
    }
    if (trimmed.length < 5) {
      setRejectError("Please provide at least 5 characters explaining the rejection.");
      return;
    }
    if (!rejectConfirmChecked) {
      setRejectError("Please confirm that you want to reject this listing request.");
      return;
    }

    setRejecting(true);
    try {
      await rejectListingRequest(selectedRequest.id, trimmed);
      toast.success("Listing request rejected with reason saved.");
      setRejectDialogOpen(false);
      await loadRequests();
      const updated = await getAdminListingRequestDetail(selectedRequest.id);
      setSelectedRequest(updated);
    } catch (err: any) {
      setRejectError(err?.message || "Rejection failed.");
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Organization Listing Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Review incoming organization submissions, inspect details, and approve or
            reject before directory publishing.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadRequests} className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Requests", value: counts.all, icon: ClipboardList, cls: "text-blue-600 bg-blue-50 border-blue-100" },
          { label: "Pending Review", value: counts.pending, icon: Clock, cls: "text-amber-600 bg-amber-50 border-amber-100" },
          { label: "Approved", value: counts.approved, icon: CheckCircle2, cls: "text-emerald-600 bg-emerald-50 border-emerald-100" },
          { label: "Rejected", value: counts.rejected, icon: XCircle, cls: "text-rose-600 bg-rose-50 border-rose-100" },
        ].map((st) => {
          const Icon = st.icon;
          return (
            <Card key={st.label} className="p-4 border-slate-200/90 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {st.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{st.value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${st.cls}`}>
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <Card className="p-4 border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            aria-label="Search listing requests"
            placeholder="Search organization, submitter, email, or type..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {["all", "pending", "approved", "rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            aria-label="Sort listing requests"
            className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Organization Name (A-Z)</option>
          </select>
        </div>
      </Card>

      {/* Table / States */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40 space-y-2">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
          <Button variant="outline" size="sm" onClick={loadRequests}>
            Retry
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">
            No Listing Requests Found
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            No organization listing submissions match your current filters.
          </p>
        </Card>
      ) : (
        <Card className="border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Organization</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Submitted By</th>
                  <th className="py-3 px-4 font-semibold">Contact Email</th>
                  <th className="py-3 px-4 font-semibold">Submitted Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((reqItem) => (
                  <tr
                    key={reqItem.id}
                    onClick={() => handleOpenDetail(reqItem)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {reqItem.organizationName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {reqItem.organizationType}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {reqItem.submittedByName || reqItem.contactPersonName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{reqItem.contactEmail}</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(reqItem.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant={statusBadgeVariant(reqItem.status)}
                        className="capitalize"
                      >
                        {reqItem.status}
                      </Badge>
                    </td>
                    <td
                      className="py-3.5 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(reqItem)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/60 text-xs">
              <span className="text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Detail Drawer */}
      <DetailDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={selectedRequest?.organizationName || "Listing Request Details"}
        subtitle={
          selectedRequest
            ? `${selectedRequest.organizationType} · Submitted ${new Date(
                selectedRequest.createdAt
              ).toLocaleString()}`
            : ""
        }
      >
        {loadingDetail && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Refreshing details...
          </div>
        )}

        {selectedRequest && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <Badge
                variant={statusBadgeVariant(selectedRequest.status)}
                className="capitalize text-xs py-1 px-2.5"
              >
                Status: {selectedRequest.status}
              </Badge>

              {selectedRequest.approvedOrganizationSlug && (
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/organizations/${selectedRequest.approvedOrganizationSlug}`}
                  >
                    View Public Profile
                    <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                  </Link>
                </Button>
              )}
            </div>

            {selectedRequest.logoUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedRequest.logoUrl}
                  alt={`${selectedRequest.organizationName} logo`}
                  className="h-12 w-12 rounded-lg object-contain bg-white border border-slate-200 p-1"
                />
                <span className="text-xs text-slate-500 break-all">
                  {selectedRequest.logoUrl}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Description
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                {selectedRequest.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Website</p>
                <a
                  href={selectedRequest.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 break-all"
                >
                  {selectedRequest.website}
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Location</p>
                <p className="font-semibold text-slate-800">
                  {selectedRequest.location || "Not specified"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Contact Person</p>
                <p className="font-semibold text-slate-800">
                  {selectedRequest.contactPersonName}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Contact Email</p>
                <p className="font-semibold text-slate-800 break-all">
                  {selectedRequest.contactEmail}
                </p>
              </div>
              {selectedRequest.contactPhone && (
                <div className="rounded-xl border border-slate-200/80 p-3 space-y-1 sm:col-span-2">
                  <p className="text-slate-400 font-semibold uppercase">Contact Phone</p>
                  <p className="font-semibold text-slate-800">
                    {selectedRequest.contactPhone}
                  </p>
                </div>
              )}
            </div>

            {selectedRequest.status === "rejected" && selectedRequest.rejectionReason && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 space-y-1">
                <p className="text-xs font-bold text-red-800">Rejection Reason</p>
                <p className="text-xs text-red-700">{selectedRequest.rejectionReason}</p>
              </div>
            )}

            {selectedRequest.status === "pending" && (
              <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-slate-200">
                <Button
                  type="button"
                  onClick={() => setApproveDialogOpen(true)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" />
                  Approve &amp; Publish
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={openRejectModal}
                  className="flex-1"
                >
                  <XCircle className="h-4 w-4 mr-1.5" />
                  Reject Request
                </Button>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Approve Confirmation Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Organization Approval</DialogTitle>
            <DialogDescription>
              Approve <strong>{selectedRequest?.organizationName}</strong>? This will
              immediately create a published record in the public Organization Directory
              and generate an audit log entry.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setApproveDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApprove}
              disabled={approving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {approving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Confirm Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Reason + Confirmation Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Listing Request</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting{" "}
              <strong>{selectedRequest?.organizationName}</strong>. Rejected organizations
              will not be published.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleReject} className="space-y-4">
            {rejectError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700"
              >
                {rejectError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="rejection-reason"
                className="text-xs font-bold text-slate-700"
              >
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                id="rejection-reason"
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why this request cannot be approved (e.g., incomplete domain verification)..."
                className="w-full rounded-lg border border-input bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={rejectConfirmChecked}
                onChange={(e) => setRejectConfirmChecked(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I confirm rejecting this listing request and recording this decision in the
                audit log.
              </span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={rejecting}>
                {rejecting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                Confirm Reject
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
