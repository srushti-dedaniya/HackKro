"use client";

import * as React from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, SlidersHorizontal, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CookiePreferences,
  DEFAULT_COOKIE_PREFERENCES,
  getStoredCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";
import { toast } from "sonner";

interface CookieConsentContextValue {
  preferences: CookiePreferences;
  openPreferences: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
}

const CookieConsentContext = React.createContext<CookieConsentContextValue>({
  preferences: DEFAULT_COOKIE_PREFERENCES,
  openPreferences: () => {},
  acceptAll: () => {},
  rejectNonEssential: () => {},
});

export function useCookieConsent() {
  return React.useContext(CookieConsentContext);
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = React.useState<CookiePreferences>(
    DEFAULT_COOKIE_PREFERENCES
  );
  const [showBanner, setShowBanner] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);

  // Editable toggle states inside Preferences Modal
  const [functionalEnabled, setFunctionalEnabled] = React.useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState(false);

  React.useEffect(() => {
    const stored = getStoredCookieConsent();
    if (stored && stored.consentGiven) {
      setPreferences(stored);
      setFunctionalEnabled(stored.functional);
      setAnalyticsEnabled(stored.analytics);
      setShowBanner(false);
    } else {
      setShowBanner(true);
    }
  }, []);

  const acceptAll = React.useCallback(() => {
    const saved = saveCookieConsent({ functional: true, analytics: true });
    setPreferences(saved);
    setFunctionalEnabled(true);
    setAnalyticsEnabled(true);
    setShowBanner(false);
    setModalOpen(false);
    toast.success("All cookie preferences saved.");
  }, []);

  const rejectNonEssential = React.useCallback(() => {
    const saved = saveCookieConsent({ functional: false, analytics: false });
    setPreferences(saved);
    setFunctionalEnabled(false);
    setAnalyticsEnabled(false);
    setShowBanner(false);
    setModalOpen(false);
    toast.success("Only strictly necessary cookies remain active.");
  }, []);

  const handleSaveCustom = React.useCallback(() => {
    const saved = saveCookieConsent({
      functional: functionalEnabled,
      analytics: analyticsEnabled,
    });
    setPreferences(saved);
    setShowBanner(false);
    setModalOpen(false);
    toast.success("Your cookie preferences have been updated.");
  }, [functionalEnabled, analyticsEnabled]);

  const openPreferences = React.useCallback(() => {
    const latest = getStoredCookieConsent();
    if (latest) {
      setFunctionalEnabled(latest.functional);
      setAnalyticsEnabled(latest.analytics);
    }
    setModalOpen(true);
  }, []);

  const contextValue = React.useMemo(
    () => ({
      preferences,
      openPreferences,
      acceptAll,
      rejectNonEssential,
    }),
    [preferences, openPreferences, acceptAll, rejectNonEssential]
  );

  return (
    <CookieConsentContext.Provider value={contextValue}>
      {children}

      {/* Global First-Visit Cookie Consent Banner */}
      {showBanner && !modalOpen && (
        <div
          role="region"
          aria-label="Cookie consent notice"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl"
        >
          <div className="rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-md p-4 sm:p-6 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Cookie className="h-5 w-5" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                      We Value Your Privacy
                    </h2>
                    <button
                      type="button"
                      onClick={rejectNonEssential}
                      className="lg:hidden p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      aria-label="Close and reject non-essential cookies"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    HackKro uses strictly necessary cookies to keep you signed in securely
                    and protect your session. With your permission, optional cookies help
                    remember preferences and improve platform experience. Read our{" "}
                    <Link
                      href="/privacy-policy"
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/cookie-policy"
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Cookie Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-nowrap items-stretch sm:items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openPreferences}
                  className="text-xs font-semibold gap-1.5"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Cookie Settings
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={rejectNonEssential}
                  className="text-xs font-semibold"
                >
                  Reject Non-Essential
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={acceptAll}
                  className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Accept All
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Cookie Preferences Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              Manage Cookie Preferences
            </DialogTitle>
            <DialogDescription>
              Customize which optional cookies HackKro may use. Essential authentication and
              security cookies remain active so your session works reliably.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            {/* 1. Strictly Necessary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Strictly Necessary Cookies
                  </span>
                  <Badge variant="success" className="text-[10px]">
                    Always Enabled
                  </Badge>
                </div>
                <input
                  type="checkbox"
                  checked
                  disabled
                  aria-label="Strictly necessary cookies always enabled"
                  className="h-4 w-4 accent-blue-600 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Required for authentication (`HttpOnly` session tokens), role access
                control, CSRF protection, and core platform stability. These cannot be
                disabled through this popup.
              </p>
            </div>

            {/* 2. Functional Cookies */}
            <label className="block rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 cursor-pointer hover:border-blue-200 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Functional Cookies
                </span>
                <input
                  type="checkbox"
                  checked={functionalEnabled}
                  onChange={(e) => setFunctionalEnabled(e.target.checked)}
                  className="h-4 w-4 accent-blue-600 rounded cursor-pointer"
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Remembers your workspace UI choices (such as preferred session view or
                non-essential display preferences) across visits.
              </p>
            </label>

            {/* 3. Analytics Cookies */}
            <label className="block rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 cursor-pointer hover:border-blue-200 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Analytics Cookies
                </span>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="h-4 w-4 accent-blue-600 rounded cursor-pointer"
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Helps us understand aggregate feature usage so we can improve HackKro
                performance. No third-party advertising trackers are used, and optional
                analytics remain disabled unless consented.
              </p>
            </label>

            {preferences.consentGiven && preferences.consentTimestamp && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>
                  Last saved:{" "}
                  {new Date(preferences.consentTimestamp).toLocaleString()}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
              <Link
                href="/privacy-policy"
                onClick={() => setModalOpen(false)}
                className="font-semibold text-blue-600 hover:underline"
              >
                Privacy Policy
              </Link>
              <span className="text-slate-300">·</span>
              <Link
                href="/cookie-policy"
                onClick={() => setModalOpen(false)}
                className="font-semibold text-blue-600 hover:underline"
              >
                Cookie Policy
              </Link>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={rejectNonEssential}
            >
              Reject Non-Essential
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={acceptAll}>
              Accept All
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveCustom}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CookieConsentContext.Provider>
  );
}
