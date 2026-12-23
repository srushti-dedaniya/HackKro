export type CookieCategory = "necessary" | "functional" | "analytics";

export interface CookiePreferences {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  consentGiven: boolean;
  consentTimestamp: string;
  version: string;
}

export const COOKIE_CONSENT_STORAGE_KEY = "hk_cookie_consent_v1";
export const COOKIE_CONSENT_COOKIE_NAME = "hk_cookie_consent";
export const COOKIE_CONSENT_VERSION = "1.0";

export const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  consentGiven: false,
  consentTimestamp: "",
  version: COOKIE_CONSENT_VERSION,
};

function parseConsentJson(raw: string | null | undefined): CookiePreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof parsed.consentGiven === "boolean" &&
      parsed.version === COOKIE_CONSENT_VERSION
    ) {
      return {
        necessary: true,
        functional: Boolean(parsed.functional),
        analytics: Boolean(parsed.analytics),
        consentGiven: Boolean(parsed.consentGiven),
        consentTimestamp:
          typeof parsed.consentTimestamp === "string" ? parsed.consentTimestamp : "",
        version: COOKIE_CONSENT_VERSION,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function readConsentCookie(): CookiePreferences | null {
  if (typeof document === "undefined") return null;
  const pairs = document.cookie ? document.cookie.split(";") : [];
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const name = pair.slice(0, idx).trim();
    if (name === COOKIE_CONSENT_COOKIE_NAME) {
      const value = decodeURIComponent(pair.slice(idx + 1).trim());
      return parseConsentJson(value);
    }
  }
  return null;
}

export function getStoredCookieConsent(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const fromStorage = parseConsentJson(
      window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)
    );
    if (fromStorage) return fromStorage;
  } catch {
    // ignore storage errors
  }
  return readConsentCookie();
}

export function saveCookieConsent(input: {
  functional: boolean;
  analytics: boolean;
}): CookiePreferences {
  const saved: CookiePreferences = {
    necessary: true,
    functional: Boolean(input.functional),
    analytics: Boolean(input.analytics),
    consentGiven: true,
    consentTimestamp: new Date().toISOString(),
    version: COOKIE_CONSENT_VERSION,
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore storage errors
    }
  }

  if (typeof document !== "undefined") {
    const maxAgeSeconds = 180 * 24 * 60 * 60; // 180 days
    const encoded = encodeURIComponent(JSON.stringify(saved));
    const secureFlag =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;

    // If user disables functional cookies, clear optional functional UI keys
    if (!saved.functional && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("hk_mentor_sessions_view");
      } catch {
        // ignore
      }
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("hk_cookie_consent_updated", { detail: saved }));
  }

  return saved;
}

export function hasCookieConsent(category: CookieCategory): boolean {
  if (category === "necessary") return true;
  const current = getStoredCookieConsent();
  if (!current || !current.consentGiven) return false;
  return Boolean(current[category]);
}
