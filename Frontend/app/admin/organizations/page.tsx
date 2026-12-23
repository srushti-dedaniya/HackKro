"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Building2,
  ExternalLink,
  Eye,
  EyeOff,
  CheckCircle2,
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
  listAdminOrganizations,
  getAdminOrganizationDetail,
  updateAdminOrganization,
} from "@/lib/week5/api";
import { AdminOrganizationItem, PaginationMeta } from "@/types/week5";
import { toast } from "sonner";

export default function AdminOrganizationsPage() {
  const [items, setItems] = React.useState<AdminOrganizationItem[]>([]);
  const [categories, setCategories] = React.useState<string[]>([]);
  const [counts, setCounts] = React.useState({
    all: 0,
    published: 0,
    unpublished: 0,
  });
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [selectedOrg, setSelectedOrg] = React.useState<AdminOrganizationItem | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadOrganizations = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await listAdminOrganizations({
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
        page,
        limit: 10,
      });
      setItems(res.items);
      setCategories(res.categories);
      setCounts(res.counts);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err?.message || "Failed to load organizations.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, page]);

  React.useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const handleOpenDetail = async (org: AdminOrganizationItem) => {
    setSelectedOrg(org);
    setDrawerOpen(true);
    try {
      const fresh = await getAdminOrganizationDetail(org.id);
      setSelectedOrg(fresh);
    } catch {
      // keep existing
    }
  };

  const handleTogglePublish = async (org: AdminOrganizationItem) => {
    setUpdatingId(org.id);
    try {
      await updateAdminOrganization(org.id, {
        isPublished: !org.isPublished,
      });
      toast.success(
        !org.isPublished
          ? `${org.name} published to public directory`
          : `${org.name} hidden from public directory`
      );
      await loadOrganizations();
      if (selectedOrg?.id === org.id) {
        const fresh = await getAdminOrganizationDetail(org.id);
        setSelectedOrg(fresh);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update organization visibility.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleSuspension = async (org: AdminOrganizationItem) => {
    const nextStatus = org.status === "approved" ? "suspended" : "approved";
    setUpdatingId(org.id);
    try {
      await updateAdminOrganization(org.id, {
        status: nextStatus,
        isPublished: nextStatus === "approved" ? org.isPublished : false,
      });
      toast.success(`Organization status set to ${nextStatus}`);
      await loadOrganizations();
      if (selectedOrg?.id === org.id) {
        const fresh = await getAdminOrganizationDetail(org.id);
        setSelectedOrg(fresh);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update organization status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Organization Directory Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Manage approved organizations, inspect publication status, and control public
            directory visibility.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadOrganizations} className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Organizations", value: counts.all, icon: Building2, cls: "text-blue-600 bg-blue-50 border-blue-100" },
          { label: "Published (Live)", value: counts.published, icon: CheckCircle2, cls: "text-emerald-600 bg-emerald-50 border-emerald-100" },
          { label: "Unpublished / Suspended", value: counts.unpublished, icon: EyeOff, cls: "text-slate-600 bg-slate-100 border-slate-200" },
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

      {/* Search & Filters */}
      <Card className="p-4 border-slate-200/90 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            aria-label="Search admin organizations"
            placeholder="Search name, website, or contact email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by publication status"
          className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Publication Statuses</option>
          <option value="published">Published (Live)</option>
          <option value="unpublished">Unpublished</option>
          <option value="suspended">Suspended</option>
        </select>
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
          <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No Organizations Found</h2>
          <p className="text-xs text-slate-500 mt-1">
            Approve listing requests or adjust your filters.
          </p>
        </Card>
      ) : (
        <Card className="border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Organization</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Website</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Created Date</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((org) => (
                  <tr
                    key={org.id}
                    onClick={() => handleOpenDetail(org)}
                    className="hover:bg-slate-50/80 cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {org.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={org.logoUrl}
                            alt={`${org.name} logo`}
                            className="h-8 w-8 rounded-lg border border-slate-200 object-contain bg-white p-0.5 shrink-0"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 font-bold text-[11px] border border-blue-100">
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{org.name}</p>
                          <p className="text-[11px] text-slate-400">/{org.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{org.category}</td>
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      {org.website ? (
                        <a
                          href={org.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          Visit
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge
                          variant={org.status === "approved" ? "success" : "destructive"}
                          className="capitalize"
                        >
                          {org.status}
                        </Badge>
                        <Badge variant={org.isPublished ? "info" : "muted"}>
                          {org.isPublished ? "Published" : "Unpublished"}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(org.createdAt).toLocaleDateString()}
                    </td>
                    <td
                      className="py-3.5 px-4 text-right space-x-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updatingId === org.id}
                        onClick={() => handleTogglePublish(org)}
                      >
                        {org.isPublished ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDetail(org)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        View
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

      {/* Organization Detail Drawer */}
      <DetailDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={selectedOrg?.name || "Organization Details"}
        subtitle={selectedOrg ? `${selectedOrg.category} · /${selectedOrg.slug}` : ""}
      >
        {selectedOrg && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Badge
                  variant={selectedOrg.status === "approved" ? "success" : "destructive"}
                  className="capitalize"
                >
                  {selectedOrg.status}
                </Badge>
                <Badge variant={selectedOrg.isPublished ? "info" : "muted"}>
                  {selectedOrg.isPublished ? "Published" : "Unpublished"}
                </Badge>
              </div>

              {selectedOrg.status === "approved" && selectedOrg.isPublished && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/organizations/${selectedOrg.slug}`}>
                    Public Profile
                    <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                  </Link>
                </Button>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Description
              </p>
              <p className="text-sm text-slate-700 leading-relaxed rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                {selectedOrg.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Website</p>
                <a
                  href={selectedOrg.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-600 hover:underline break-all"
                >
                  {selectedOrg.website || "—"}
                </a>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Location</p>
                <p className="font-semibold text-slate-800">
                  {selectedOrg.location || "—"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Contact Person</p>
                <p className="font-semibold text-slate-800">
                  {selectedOrg.contactPersonName || "—"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 space-y-1">
                <p className="text-slate-400 font-semibold uppercase">Admin Contact</p>
                <p className="font-semibold text-slate-800 break-all">
                  {selectedOrg.contactEmail || "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                disabled={updatingId === selectedOrg.id}
                onClick={() => handleTogglePublish(selectedOrg)}
                className="flex-1"
              >
                {selectedOrg.isPublished
                  ? "Unpublish from Directory"
                  : "Publish to Directory"}
              </Button>
              <Button
                type="button"
                variant={selectedOrg.status === "approved" ? "destructive" : "default"}
                disabled={updatingId === selectedOrg.id}
                onClick={() => handleToggleSuspension(selectedOrg)}
                className="flex-1"
              >
                {selectedOrg.status === "approved"
                  ? "Suspend Organization"
                  : "Restore Approved Status"}
              </Button>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
