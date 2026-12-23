"use client";

import * as React from "react";
import {
  History,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listAdminAuditLogs } from "@/lib/week5/api";
import { AdminAuditLogItem, PaginationMeta } from "@/types/week5";

export default function AdminAuditLogsPage() {
  const [items, setItems] = React.useState<AdminAuditLogItem[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [actionFilter, setActionFilter] = React.useState("all");
  const [entityFilter, setEntityFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadLogs = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await listAdminAuditLogs({
        action: actionFilter,
        entityType: entityFilter,
        page,
        limit: 20,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err?.message || "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [actionFilter, entityFilter, page]);

  React.useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Admin Audit Logs
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Immutable server-generated trail of listing approvals, rejections, organization
            updates, and inquiry status changes.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadLogs} className="w-fit">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      <Card className="p-4 border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by audit action"
          className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Admin Actions</option>
          <option value="LISTING_REQUEST_APPROVED">Listing Request Approved</option>
          <option value="LISTING_REQUEST_REJECTED">Listing Request Rejected</option>
          <option value="ORGANIZATION_UPDATED">Organization Updated</option>
          <option value="INQUIRY_STATUS_UPDATED">Inquiry Status Updated</option>
        </select>

        <select
          value={entityFilter}
          onChange={(e) => {
            setEntityFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by entity type"
          className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-700"
        >
          <option value="all">All Entity Types</option>
          <option value="listing_request">Listing Requests</option>
          <option value="organization">Organizations</option>
          <option value="partnership_inquiry">Partnership Inquiries</option>
        </select>
      </Card>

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
          <History className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">No Audit Logs Yet</h2>
          <p className="text-xs text-slate-500 mt-1">
            Admin actions will appear here automatically.
          </p>
        </Card>
      ) : (
        <Card className="border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Administrator</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Entity</th>
                  <th className="py-3 px-4 font-semibold">State Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{log.adminName}</p>
                      <p className="text-[11px] text-slate-500">{log.adminEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          log.action === "LISTING_REQUEST_REJECTED"
                            ? "destructive"
                            : log.action === "LISTING_REQUEST_APPROVED"
                            ? "success"
                            : "info"
                        }
                      >
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{log.entityType}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {log.entityId}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[11px] font-mono text-slate-600">
                      <span>{JSON.stringify(log.previousState)}</span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="font-semibold text-slate-900">
                        {JSON.stringify(log.newState)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/60 text-xs">
              <span className="text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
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
    </div>
  );
}
