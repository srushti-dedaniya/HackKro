"use client";

import * as React from "react";
import {
  Search,
  Handshake,
  Mail,
  Phone,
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
import { DetailDrawer } from "@/components/common/DetailDrawer";
import {
  listAdminInquiries,
  getAdminInquiryDetail,
  updateAdminInquiryStatus,
} from "@/lib/week5/api";
import {
  PaginationMeta,
  PartnershipInquiryItem,
  PartnershipInquiryStatus,
} from "@/types/week5";
import { toast } from "sonner";

function inquiryStatusVariant(status: PartnershipInquiryStatus) {
  if (status === "NEW") return "info";
  if (status === "CONTACTED") return "warning";
  return "success";
}

export default function AdminPartnershipInquiriesPage() {
  const [items, setItems] = React.useState<PartnershipInquiryItem[]>([]);
  const [counts, setCounts] = React.useState({
    all: 0,
    NEW: 0,
    CONTACTED: 0,
    CLOSED: 0,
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
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [selectedInquiry, setSelectedInquiry] =
    React.useState<PartnershipInquiryItem | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editStatus, setEditStatus] = React.useState<PartnershipInquiryStatus>("NEW");
  const [adminNotes, setAdminNotes] = React.useState("");
  const [savingStatus, setSavingStatus] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadInquiries = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await listAdminInquiries({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 10,
      });
      setItems(res.items);
      setCounts(res.counts);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err?.message || "Failed to load partnership inquiries.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  React.useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const handleOpenDetail = async (inq: PartnershipInquiryItem) => {
    setSelectedInquiry(inq);
    setEditStatus(inq.status);
    setAdminNotes(inq.adminNotes || "");
    setDrawerOpen(true);
    try {
      const fresh = await getAdminInquiryDetail(inq.id);
      setSelectedInquiry(fresh);
      setEditStatus(fresh.status);
      setAdminNotes(fresh.adminNotes || "");
    } catch {
      // keep existing
    }
  };

  const handleQuickStatusUpdate = async (
    inqId: string,
    newStatus: PartnershipInquiryStatus
  ) => {
    try {
      await updateAdminInquiryStatus(inqId, { status: newStatus });
      toast.success(`Inquiry status updated to ${newStatus}`);
      await loadInquiries();
      if (selectedInquiry?.id === inqId) {
        const fresh = await getAdminInquiryDetail(inqId);
        setSelectedInquiry(fresh);
        setEditStatus(fresh.status);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update inquiry status.");
    }
  };

  const handleSaveDrawerUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setSavingStatus(true);
    try {
      await updateAdminInquiryStatus(selectedInquiry.id, {
        status: editStatus,
        adminNotes: adminNotes.trim(),
      });
      toast.success(`Inquiry updated to ${editStatus}`);
      await loadInquiries();
      const fresh = await getAdminInquiryDetail(selectedInquiry.id);
      setSelectedInquiry(fresh);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save inquiry update.");
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Partnership Inquiries
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Track inbound sponsorship, campus hiring, and mentorship partnership inquiries.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadInquiries} className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Inquiries", value: counts.all },
          { label: "NEW", value: counts.NEW },
          { label: "CONTACTED", value: counts.CONTACTED },
          { label: "CLOSED", value: counts.CLOSED },
        ].map((c) => (
          <Card key={c.label} className="p-4 border-slate-200/90">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {c.label}
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{c.value}</p>
          </Card>
        ))}
      </div>

      {/* Search & Status Filters */}
      <Card className="p-4 border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            aria-label="Search partnership inquiries"
            placeholder="Search organization, contact name, or interest..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "NEW", "CONTACTED", "CLOSED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {st === "all" ? "All Inquiries" : st}
            </button>
          ))}
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center border-slate-200/90">
          <Handshake className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No Inquiries Found</h2>
          <p className="text-xs text-slate-500 mt-1">
            No partnership inquiries match your current filters.
          </p>
        </Card>
      ) : (
        <Card className="border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Organization</th>
                  <th className="py-3 px-4 font-semibold">Contact Person</th>
                  <th className="py-3 px-4 font-semibold">Partnership Interest</th>
                  <th className="py-3 px-4 font-semibold">Submitted Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((inq) => (
                  <tr
                    key={inq.id}
                    onClick={() => handleOpenDetail(inq)}
                    className="hover:bg-slate-50/80 cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {inq.organizationName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{inq.contactName}</td>
                    <td className="py-3.5 px-4 text-blue-700 font-semibold">
                      {inq.partnershipInterest}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={inquiryStatusVariant(inq.status)}>
                        {inq.status}
                      </Badge>
                    </td>
                    <td
                      className="py-3.5 px-4 text-right space-x-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          handleQuickStatusUpdate(
                            inq.id,
                            e.target.value as PartnershipInquiryStatus
                          )
                        }
                        aria-label={`Change status for ${inq.organizationName}`}
                        className="h-8 rounded-md border border-input bg-white px-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(inq)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Details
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

      {/* Inquiry Detail Drawer (Private Contact Information Strictly Admin-Only) */}
      <DetailDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={selectedInquiry?.organizationName || "Partnership Inquiry"}
        subtitle={
          selectedInquiry
            ? `${selectedInquiry.partnershipInterest} · ${selectedInquiry.organizationType}`
            : ""
        }
      >
        {selectedInquiry && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <Badge variant={inquiryStatusVariant(selectedInquiry.status)}>
                Status: {selectedInquiry.status}
              </Badge>
              <span className="text-xs text-slate-400">
                {new Date(selectedInquiry.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2 text-xs">
              <p className="font-bold text-slate-900">Authorized Contact Information</p>
              <p className="text-slate-700 font-semibold">
                {selectedInquiry.contactName}
              </p>
              <p className="flex items-center gap-1.5 text-slate-700 break-all">
                <Mail className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                {selectedInquiry.email}
              </p>
              {selectedInquiry.phone && (
                <p className="flex items-center gap-1.5 text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  {selectedInquiry.phone}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Message
              </p>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line rounded-xl border border-slate-200 bg-white p-3.5">
                {selectedInquiry.message}
              </p>
            </div>

            <form
              onSubmit={handleSaveDrawerUpdate}
              className="space-y-3 pt-3 border-t border-slate-200"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-inquiry-status"
                  className="text-xs font-bold text-slate-700"
                >
                  Update Inquiry Status
                </label>
                <select
                  id="drawer-inquiry-status"
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as PartnershipInquiryStatus)
                  }
                  className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-semibold text-slate-800"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-inquiry-notes"
                  className="text-xs font-bold text-slate-700"
                >
                  Internal Admin Notes
                </label>
                <textarea
                  id="drawer-inquiry-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record follow-up notes..."
                  className="w-full rounded-lg border border-input bg-white p-2.5 text-xs text-slate-800"
                />
              </div>

              <Button type="submit" disabled={savingStatus} className="w-full">
                {savingStatus && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                Save Status Update
              </Button>
            </form>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
