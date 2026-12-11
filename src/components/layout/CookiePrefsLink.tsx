"use client";

import { OPEN_COOKIE_PREFS } from "@/components/analytics/CookieBanner";

export function CookiePrefsLink() {
  return (
    <button type="button" className="link-underline" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFS))}>
      Preferenze cookie
    </button>
  );
}
