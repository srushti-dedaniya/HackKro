"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Send,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitListingRequest } from "@/lib/week5/api";
import { toast } from "sonner";

const ORG_CATEGORIES = [
  "Startup",
  "Enterprise",
  "College",
  "Research Lab",
  "Community",
  "NGO",
];

export default function SubmitOrganizationListingPage() {
  const [organizationName, setOrganizationName] = React.useState("");
  const [organizationType, setOrganizationType] = React.useState("Startup");
  const [website, setWebsite] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [contactPersonName, setContactPersonName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [submittedRecord, setSubmittedRecord] = React.useState<{
    id: string;
    organizationName: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (organizationName.trim().length < 2) {
      setError("Please enter a valid organization name (at least 2 characters).");
      return;
    }
    if (!/^https?:\/\//i.test(website.trim())) {
      setError("Website URL must start with http:// or https://");
      return;
    }
    if (logoUrl.trim() && !/^https?:\/\//i.test(logoUrl.trim())) {
      setError("Logo URL must start with http:// or https://");
      return;
    }
    if (description.trim().length < 20) {
      setError("Description must be at least 20 characters.");
      return;
    }
    if (contactPersonName.trim().length < 2) {
      setError("Please provide a valid contact person name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setError("Please enter a valid contact email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitListingRequest({
        organizationName: organizationName.trim(),
        organizationType,
        website: website.trim(),
        logoUrl: logoUrl.trim() || undefined,
        location: location.trim() || undefined,
        description: description.trim(),
        contactPersonName: contactPersonName.trim(),
        contactEmail: contactEmail.trim().toLowerCase(),
        contactPhone: contactPhone.trim() || undefined,
        submittedByName: contactPersonName.trim(),
      });
      setSubmittedRecord({
        id: res.id,
        organizationName: res.organizationName,
      });
      toast.success("Listing request submitted for admin approval!");
    } catch (err: any) {
      setError(err?.message || "Failed to submit listing request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        <Button asChild variant="ghost" size="sm" className="text-slate-600 -ml-2">
          <Link href="/organizations" className="inline-flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Directory
          </Link>
        </Button>

        <Card className="p-5 sm:p-8 border-slate-200/90 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Submit Organization Listing Request
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                All submissions undergo HackKro administrator verification before
                publishing to the public directory.
              </p>
            </div>
          </div>

          {submittedRecord ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3"
            >
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                Listing Request Received
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 max-w-md mx-auto">
                <strong>{submittedRecord.organizationName}</strong> is now{" "}
                <span className="font-semibold">Pending Review</span>. Once an
                administrator approves it, your profile will be published automatically in
                the directory.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/organizations">Browse Directory</Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSubmittedRecord(null);
                    setOrganizationName("");
                    setWebsite("");
                    setLogoUrl("");
                    setDescription("");
                    setLocation("");
                    setContactPersonName("");
                    setContactEmail("");
                    setContactPhone("");
                  }}
                >
                  Submit Another Request
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="org-name"
                    className="text-xs font-bold text-slate-700"
                  >
                    Organization Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="org-name"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g., NovaAI Research"
                    required
                    className="h-9 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="org-type"
                    className="text-xs font-bold text-slate-700"
                  >
                    Organization Category / Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="org-type"
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
                  >
                    {ORG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="org-website"
                    className="text-xs font-bold text-slate-700"
                  >
                    Official Website <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="org-website"
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://your-organization.com"
                    required
                    className="h-9 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="org-location"
                    className="text-xs font-bold text-slate-700"
                  >
                    Location (City, Country)
                  </label>
                  <Input
                    id="org-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bengaluru, India"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="org-logo"
                  className="text-xs font-bold text-slate-700"
                >
                  Logo Image URL (Optional)
                </label>
                <Input
                  id="org-logo"
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://cdn.example.com/logo.png"
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="org-description"
                  className="text-xs font-bold text-slate-700"
                >
                  Organization Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="org-description"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your organization's mission, student developer programs, or hackathon initiatives..."
                  required
                  className="w-full rounded-lg border border-input bg-white p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-person"
                    className="text-xs font-bold text-slate-700"
                  >
                    Contact Person <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="contact-person"
                    value={contactPersonName}
                    onChange={(e) => setContactPersonName(e.target.value)}
                    placeholder="Full name"
                    required
                    className="h-9 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="text-xs font-bold text-slate-700"
                  >
                    Contact Email <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="contact@org.com"
                    required
                    className="h-9 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-phone"
                    className="text-xs font-bold text-slate-700"
                  >
                    Phone Number
                  </label>
                  <Input
                    id="contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                Your contact email and phone remain private to HackKro administrators and
                are never displayed on public directory pages.
              </p>

              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting Request...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Listing Request
                  </>
                )}
              </Button>
            </form>
          )}
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}
