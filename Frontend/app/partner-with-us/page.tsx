"use client";

import * as React from "react";
import Link from "next/link";
import {
  Handshake,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Send,
  Building2,
  Users,
  Trophy,
} from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitPartnershipInquiry } from "@/lib/week5/api";
import { toast } from "sonner";

const ORG_TYPES = ["Enterprise", "Startup", "College", "Research Lab", "Community", "NGO"];
const PARTNERSHIP_INTERESTS = [
  "Hackathon Sponsorship",
  "Campus Drive",
  "Hiring Partner",
  "Mentorship Program",
  "Community Partner",
  "Other",
];

export default function PartnerWithUsPage() {
  const [organizationName, setOrganizationName] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [organizationType, setOrganizationType] = React.useState("Enterprise");
  const [partnershipInterest, setPartnershipInterest] = React.useState(
    "Hackathon Sponsorship"
  );
  const [message, setMessage] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [submittedInfo, setSubmittedInfo] = React.useState<{
    id: string;
    organizationName: string;
    partnershipInterest: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (organizationName.trim().length < 2) {
      setError("Organization name must be at least 2 characters.");
      return;
    }
    if (contactName.trim().length < 2) {
      setError("Contact person's name must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (phone.trim() && !/^[+\d\s().-]{7,20}$/.test(phone.trim())) {
      setError("Please enter a valid phone number (7–20 digits/symbols).");
      return;
    }
    if (message.trim().length < 15) {
      setError("Please describe your partnership goals (at least 15 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitPartnershipInquiry({
        organizationName: organizationName.trim(),
        contactName: contactName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        organizationType,
        partnershipInterest,
        message: message.trim(),
      });
      setSubmittedInfo({
        id: res.id,
        organizationName: res.organizationName,
        partnershipInterest: res.partnershipInterest,
      });
      toast.success("Partnership inquiry submitted successfully!");
    } catch (err: any) {
      setError(err?.message || "Failed to submit partnership inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Context Column */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="p-6 border-slate-200/90 space-y-4">
              <Badge variant="info" className="w-fit">
                <Handshake className="h-3.5 w-3.5" />
                HackKro Partnerships
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Partner With HackKro
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Collaborate with India&apos;s campus builders, verified mentors, judges,
                and placement cells to host hackathons, sponsor tracks, and recruit top
                engineering talent.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <Trophy className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Sponsor Flagship Hackathons
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Publish custom problem statements, evaluate prototypes, and award API
                      credits or prizes.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <Users className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Campus Hiring &amp; Mentorship
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Connect with placement cells and mentor top-performing hackathon teams.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <Building2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Ecosystem Directory Visibility
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Looking to list your organization publicly?{" "}
                      <Link
                        href="/organizations/submit"
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Submit a listing request
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Form Column */}
          <Card className="lg:col-span-7 p-5 sm:p-8 border-slate-200/90 space-y-5">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Partnership Inquiry Form
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Share your organization details and partnership goals. Our team will review
                and reach out promptly.
              </p>
            </div>

            {submittedInfo ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3"
              >
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">
                  Inquiry Submitted Successfully
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 max-w-md mx-auto">
                  Thank you! Your inquiry from{" "}
                  <strong>{submittedInfo.organizationName}</strong> regarding{" "}
                  <strong>{submittedInfo.partnershipInterest}</strong> has been logged
                  for our partnerships team.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/organizations">View Organization Directory</Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSubmittedInfo(null);
                      setOrganizationName("");
                      setContactName("");
                      setEmail("");
                      setPhone("");
                      setMessage("");
                    }}
                  >
                    Send Another Inquiry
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
                      htmlFor="partner-org"
                      className="text-xs font-bold text-slate-700"
                    >
                      Organization Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="partner-org"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="e.g., Acme Cloud Pvt Ltd"
                      required
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-contact"
                      className="text-xs font-bold text-slate-700"
                    >
                      Contact Person Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="partner-contact"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      required
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-email"
                      className="text-xs font-bold text-slate-700"
                    >
                      Work Email <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="partner-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-phone"
                      className="text-xs font-bold text-slate-700"
                    >
                      Phone Number
                    </label>
                    <Input
                      id="partner-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-org-type"
                      className="text-xs font-bold text-slate-700"
                    >
                      Organization Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="partner-org-type"
                      value={organizationType}
                      onChange={(e) => setOrganizationType(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
                    >
                      {ORG_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-interest"
                      className="text-xs font-bold text-slate-700"
                    >
                      Partnership Interest <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="partner-interest"
                      value={partnershipInterest}
                      onChange={(e) => setPartnershipInterest(e.target.value)}
                      className="w-full h-9 rounded-lg border border-input bg-white px-3 text-xs font-medium text-slate-800"
                    >
                      {PARTNERSHIP_INTERESTS.map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="partner-message"
                    className="text-xs font-bold text-slate-700"
                  >
                    Partnership Proposal / Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="partner-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about the sponsorship, campus drive, mentorship track, or collaboration you have in mind..."
                    required
                    className="w-full rounded-lg border border-input bg-white p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <p className="text-[11px] text-slate-500">
                  Private contact details are restricted exclusively to authorized HackKro
                  administrators.
                </p>

                <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting Inquiry...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Partnership Inquiry
                    </>
                  )}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
