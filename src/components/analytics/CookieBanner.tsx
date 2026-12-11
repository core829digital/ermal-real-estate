"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { readConsent, writeConsent } from "./consent";

export const OPEN_COOKIE_PREFS = "cn:cookie-prefs";

/** Banner cookie: scelta libera e simmetrica (Accetta / Rifiuta stesso peso). */
export function CookieBanner({ analyticsEnabled }: { analyticsEnabled: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setOpen(readConsent() === null), 1200);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_PREFS, reopen);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(OPEN_COOKIE_PREFS, reopen);
    };
  }, []);

  const choose = (c: "granted" | "denied") => {
    writeConsent(c);
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-live="polite"
          aria-label="Preferenze cookie"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-3 bottom-3 z-[60] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[26rem]"
        >
          <div className="rounded-3xl border border-line bg-bg-elev/95 p-5 shadow-lift backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-brand-mist text-brand-fg">
                <Cookie className="size-4" strokeWidth={1.75} />
              </span>
              <div className="text-sm leading-relaxed text-fg-muted">
                <p className="font-semibold text-fg">Rispettiamo la tua privacy</p>
                <p className="mt-1">
                  Usiamo cookie tecnici necessari al sito
                  {analyticsEnabled ? " e, solo con il tuo consenso, Google Analytics per statistiche anonime." : ". Le statistiche (Google Analytics) si attivano solo con il tuo consenso."}{" "}
                  <Link href="/privacy#cookie" className="font-medium text-brand-fg underline underline-offset-4">
                    Dettagli
                  </Link>
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => choose("denied")}
                className="h-10 rounded-full border border-line-strong text-sm font-semibold transition-colors hover:bg-fg/5"
              >
                Rifiuta
              </button>
              <button type="button" onClick={() => choose("granted")} className="h-10 rounded-full bg-fg text-sm font-semibold text-bg transition-shadow hover:shadow-lift">
                Accetta
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
