"use client";

import Link from "next/link";
import { ArrowLeft, Cookie, SlidersHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCookieConsent } from "@/components/common/CookieConsentManager";

export default function CookiePolicyPage() {
  const { preferences, openPreferences } = useCookieConsent();

  return (
    <div className="min-h-screen bg-slate-50/70 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to HackKro
          </Link>
          <Link
            href="/privacy-policy"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View Privacy Policy
          </Link>
        </div>

        <Card className="p-6 sm:p-8 border-slate-200/90 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                <Cookie className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  HackKro Cookie Policy
                </h1>
                <p className="text-xs text-slate-500">
                  How cookies and consent preferences are managed on HackKro
                </p>
              </div>
            </div>

            <Button type="button" size="sm" onClick={openPreferences}>
              <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
              Manage Cookie Settings
            </Button>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">1. Strictly Necessary Cookies</span>
                <Badge variant="success" className="text-[10px]">
                  Always Active
                </Badge>
              </div>
              <p className="text-xs">
                Includes `token` (`HttpOnly` authentication cookie) and `hk_cookie_consent`
                (stores your consent decision). Required for login, authorization, and
                platform security. Cannot be disabled.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">2. Functional Cookies</span>
                <Badge
                  variant={preferences.functional ? "success" : "muted"}
                  className="text-[10px]"
                >
                  {preferences.functional ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs">
                Remembers non-essential user interface preferences such as preferred session
                display mode across visits.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">3. Analytics Cookies</span>
                <Badge
                  variant={preferences.analytics ? "success" : "muted"}
                  className="text-[10px]"
                >
                  {preferences.analytics ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs">
                Used only when explicitly permitted to measure feature adoption and improve
                dashboard usability. No cross-site ad tracking scripts are active.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
