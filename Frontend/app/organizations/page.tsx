"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Search,
  MapPin,
  ExternalLink,
  ArrowRight,
  PlusCircle,
  Handshake,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listPublicOrganizations } from "@/lib/week5/api";
import { PaginationMeta, PublicOrganization } from "@/types/week5";

export default function OrganizationsDirectoryPage() {
  const [organizations, setOrganizations] = React.useState<PublicOrganization[]>([]);
  const [categories, setCategories] = React.useState<string[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadDirectory = React.useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await listPublicOrganizations({
        search: debouncedSearch,
        category,
        page,
        limit: 9,
      });
      setOrganizations(res.organizations);
      setCategories(res.categories);
      setPagination(res.pagination);
    } catch (err: any) {
      setError(err?.message || "Failed to load organization directory.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, page]);

  React.useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Directory Header */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Organization Directory
              </h1>
              <Badge variant="info">Verified Partners &amp; Institutions</Badge>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Explore approved startups, enterprises, colleges, research labs, and builder
              communities powering HackKro hackathons and campus programs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button asChild variant="outline" size="sm">
              <Link href="/partner-with-us" className="flex items-center gap-1.5">
                <Handshake className="h-4 w-4 text-blue-600" />
                Partner With Us
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/organizations/submit" className="flex items-center gap-1.5">
                <PlusCircle className="h-4 w-4" />
                Submit Listing Request
              </Link>
            </Button>
          </div>
        </div>

        {/* Search & Category Filter */}
        <Card className="p-4 border-slate-200/90 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              />
              <Input
                type="search"
                aria-label="Search approved organizations"
                placeholder="Search by organization name, category, location, or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter organizations by category"
              className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {/* Results */}
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <span className="text-xs font-medium">Loading organizations...</span>
            </div>
          </div>
        ) : error ? (
          <Card className="p-8 text-center border-red-200 bg-red-50/40 space-y-3">
            <AlertCircle className="h-9 w-9 text-red-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">{error}</p>
            <Button onClick={loadDirectory} variant="outline" size="sm">
              Retry
            </Button>
          </Card>
        ) : organizations.length === 0 ? (
          <Card className="p-10 text-center border-slate-200/90 space-y-3">
            <Building2 className="h-10 w-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">
              No Organizations Found
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No approved organizations matched your current search or category filter.
            </p>
            {(debouncedSearch || category !== "all") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setCategory("all");
                  setPage(1);
                }}
              >
                Clear Filters
              </Button>
            )}
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {organizations.map((org) => (
                <Card
                  key={org.id}
                  className="p-5 border-slate-200/90 flex flex-col justify-between gap-4 card-hover"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {org.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={org.logoUrl}
                            alt={`${org.name} logo`}
                            loading="lazy"
                            className="h-11 w-11 rounded-xl border border-slate-200 object-contain bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 font-extrabold text-sm border border-blue-100">
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-slate-900 truncate">
                            {org.name}
                          </h2>
                          <Badge variant="outline" className="text-[11px] mt-0.5">
                            {org.category}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {org.description}
                    </p>

                    {org.location && (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{org.location}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    {org.website ? (
                      <a
                        href={org.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
                      >
                        Website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span />
                    )}

                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/organizations/${org.slug}`}
                        className="flex items-center gap-1"
                      >
                        View Profile
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
                  organizations)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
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
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
