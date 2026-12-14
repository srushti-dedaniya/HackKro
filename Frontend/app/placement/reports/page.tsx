"use client";

import * as React from "react";
import {
  Download,
  Search,
  Award,
  Users,
  CheckCircle2,
  Building2,
  Loader2,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlacementReports, downloadPlacementCsv } from "@/lib/placement/api";
import { PlacementReportData } from "@/types/placement";
import { toast } from "sonner";

export default function PlacementReportsPage() {
  const [report, setReport] = React.useState<PlacementReportData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [exporting, setExporting] = React.useState(false);

  const loadReports = React.useCallback(async () => {
    setError("");
    try {
      const data = await getPlacementReports({ search, status: statusFilter });
      setReport(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load placement reports.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  React.useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadPlacementCsv();
      toast.success("Placement report exported to CSV!");
    } catch (err: any) {
      toast.error(err?.message || "CSV export failed.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <Card className="p-6 text-center border-red-200 bg-red-50/40">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{error}</p>
        </Card>
      </div>
    );
  }

  const { summary, companyWisePlacements, students } = report;

  const summaryCards = [
    {
      label: "Total Eligible Students",
      value: summary.totalEligibleStudents,
      icon: Users,
      color: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Placed Students",
      value: summary.placedStudents,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
    {
      label: "Unplaced Students",
      value: summary.unplacedStudents,
      icon: Award,
      color: "text-amber-600 bg-amber-50 border-amber-100",
    },
    {
      label: "Placement Percentage",
      value: `${summary.placementPercentage}%`,
      icon: TrendingUp,
      color: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Placement Status &amp; Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Track placed and unplaced students, company-wise offers, and export CSV summaries.
          </p>
        </div>

        <Button onClick={handleExportCsv} disabled={exporting} size="sm" className="w-fit">
          {exporting ? (
            <>
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4 mr-1.5" />
              Export CSV Report
            </>
          )}
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <Card key={idx} className="p-4 sm:p-5 flex items-center justify-between border-slate-200/90">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {c.label}
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  {c.value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl border ${c.color}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Company-wise Placement Breakdown */}
      <Card className="p-5 sm:p-6 border-slate-200/90 space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            Company-Wise Placement Summary
          </h2>
        </div>

        {companyWisePlacements.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No students have been marked as Placed yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {companyWisePlacements.map((comp) => (
              <div
                key={comp.companyName}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{comp.companyName}</h3>
                  <Badge variant="success">{comp.hiredCount} Hired</Badge>
                </div>
                <p className="text-xs text-slate-600">
                  Roles: {comp.roles.join(", ") || "Campus Offer"}
                </p>
                <p className="text-xs font-semibold text-blue-700">
                  Packages: {comp.packages.join(", ") || "N/A"}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Placed vs Unplaced Filter & Student Report Table */}
      <Card className="p-5 border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search students, branch, or placed company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["all", "Placed", "Unplaced"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {st === "all" ? "All Students" : `${st} Students`}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-3 font-semibold">Student</th>
                <th className="py-3 px-3 font-semibold">Branch</th>
                <th className="py-3 px-3 font-semibold">CGPA</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold">Company</th>
                <th className="py-3 px-3 font-semibold">Package</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <p className="font-bold text-slate-900">{st.fullName}</p>
                    <p className="text-[11px] text-slate-500">{st.email}</p>
                  </td>
                  <td className="py-3 px-3 text-slate-700">{st.branch}</td>
                  <td className="py-3 px-3 font-semibold text-slate-800">{st.cgpa}</td>
                  <td className="py-3 px-3">
                    <Badge variant={st.placementStatus === "Placed" ? "success" : "muted"}>
                      {st.placementStatus}
                    </Badge>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    {st.placedCompany ? `${st.placedCompany} (${st.placedRole})` : "—"}
                  </td>
                  <td className="py-3 px-3 font-semibold text-blue-700">
                    {st.placedPackage || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
