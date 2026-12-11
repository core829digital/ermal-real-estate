"use client";

/** Preferenze cookie (GDPR): Google Analytics si carica SOLO dopo il consenso. */
export const CONSENT_KEY = "cn-consent";
export type Consent = "granted" | "denied";
export const CONSENT_EVENT = "cn:consent";

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function writeConsent(c: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, c);
  } catch {}
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: c }));
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Evento GA4 (no-op senza consenso o senza ID di misurazione). */
export function track(event: string, params?: Record<string, string | number | boolean>) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") window.gtag("event", event, params ?? {});
}
