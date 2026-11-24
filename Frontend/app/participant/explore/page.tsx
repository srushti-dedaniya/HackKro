"use client";

import * as React from "react";
import { Search, SlidersHorizontal, Loader2, Sparkles, Trophy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/participant/opportunities/OpportunityCard";
import { RegistrationModal } from "@/components/participant/opportunities/RegistrationModal";
import { getOpportunities, getMyRegistrations } from "@/lib/participant/api";
import { Opportunity, Registration } from "@/types/participant";

export default function ExplorePage() {
  const [opportunities, setOpportunities] = React.useState<Opportunity[]>([]);
  const [registrations, setRegistrations] = React.useState<Registration[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Filters
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [mode, setMode] = React.useState("all");

  // Registration Modal
  const [selectedOpportunity, setSelectedOpportunity] = React.useState<Opportunity | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    try {
      const [opps, regs] = await Promise.all([
        getOpportunities({ search, category, status, mode }),
        getMyRegistrations(),
      ]);
      setOpportunities(opps);
      setRegistrations(regs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, category, status, mode]);

  React.useEffect(() => {
    loadData();
    const handleStorage = () => loadData();
    window.addEventListener("hk_storage_update", handleStorage);
    return () => window.removeEventListener("hk_storage_update", handleStorage);
  }, [loadData]);

  const registeredOpIds = React.useMemo(() => {
    return new Set(registrations.map((r) => r.opportunityId));
  }, [registrations]);

  const handleOpenRegister = (op: Opportunity) => {
    setSelectedOpportunity(op);
    setIsModalOpen(true);
  };

  const CATEGORIES = [
    { key: "all", label: "All Categories" },
    { key: "hackathon", label: "Hackathons" },
    { key: "ideathon", label: "Ideathons" },
    { key: "hiring", label: "Hiring Challenges" },
    { key: "workshop", label: "Workshops" },
  ];

  const STATUSES = [
    { key: "all", label: "All Statuses" },
    { key: "open", label: "Open" },
    { key: "closing-soon", label: "Closing Soon" },
    { key: "ongoing", label: "Ongoing" },
    { key: "closed", label: "Closed" },
  ];

  const MODES = [
    { key: "all", label: "All Modes" },
    { key: "Online", label: "Virtual / Online" },
    { key: "Offline", label: "In-Person / Offline" },
    { key: "Hybrid", label: "Hybrid" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Explore Opportunities
            </h1>
            <span className="flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> National Catalog
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Discover premier student hackathons, innovation challenges, and tech hiring sprints across India.
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs self-start md:self-auto">
          Showing <span className="text-blue-600 font-bold">{opportunities.length}</span> opportunities
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by title, technology, organizer, or keywords (e.g. AI, Fintech, Python)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9.5 h-10 bg-slate-50/50 border-slate-200 text-sm"
          />
        </div>

        {/* Dropdowns / Pills */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters:</span>
          </div>

          {/* Category Dropdown */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          {/* Mode Dropdown */}
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {MODES.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>

          {(search || category !== "all" || status !== "all" || mode !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setStatus("all");
                setMode("all");
              }}
              className="h-8.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Grid of Opportunities */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.map((op) => (
            <OpportunityCard
              key={op.id}
              opportunity={op}
              isRegistered={registeredOpIds.has(op.id)}
              onRegisterClick={handleOpenRegister}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
            <Trophy className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            No Opportunities Found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mb-4">
            We couldn&apos;t find any hackathons matching your search query and active filters.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setStatus("all");
              setMode("all");
            }}
            className="text-xs font-semibold"
          >
            Clear Search &amp; Filters
          </Button>
        </div>
      )}

      {/* Interactive Registration Modal */}
      <RegistrationModal
        opportunity={selectedOpportunity}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

