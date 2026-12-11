"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent, type Consent } from "./consent";

/**
 * Google Analytics 4 con Consent Mode v2.
 * Nessuno script Google viene scaricato finché l'utente non accetta:
 * approccio conforme alle linee guida del Garante Privacy sui cookie analitici.
 */
export function Analytics({ gaId, nonce }: { gaId?: string; nonce?: string }) {
  const [consent, setConsent] = useState<Consent | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la preferenza è salvata nel browser
    setConsent(readConsent());
    const onChange = (e: Event) => setConsent((e as CustomEvent<Consent>).detail);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  useEffect(() => {
    if (consent === "denied" && typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
  }, [consent]);

  if (!gaId || consent !== "granted") return null;
  const id = JSON.stringify(gaId);
  return (
    <>
      <Script id="ga-consent" nonce={nonce} strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
gtag('js',new Date());gtag('config',${id},{anonymize_ip:true});`}
      </Script>
      <Script id="ga-src" nonce={nonce} strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />
    </>
  );
}
