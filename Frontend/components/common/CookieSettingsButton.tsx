"use client";

import * as React from "react";
import { Cookie } from "lucide-react";
import { useCookieConsent } from "@/components/common/CookieConsentManager";

export function CookieSettingsButton() {
  const { openPreferences } = useCookieConsent();

  return (
    <button
      type="button"
      onClick={openPreferences}
      className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors font-medium"
    >
      <Cookie className="h-3.5 w-3.5" />
      Cookie Settings
    </button>
  );
}
