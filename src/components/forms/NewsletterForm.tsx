"use client";

import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { track } from "@/components/analytics/consent";
import { cn } from "@/lib/utils";
import { Honeypot, postJson } from "./fields";
import { TurnstileField } from "./TurnstileField";

export function NewsletterForm({ tone = "default" }: { tone?: "default" | "inverse" }) {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const ts = useRef<TurnstileInstance | undefined>(undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setState("error");
      setMessage("Attendi il completamento della verifica anti-bot.");
      return;
    }
    setState("loading");
    const { ok, data } = await postJson("/api/newsletter", { email, turnstileToken: token, ...(hp ? { website: hp } : {}) });
    if (ok) {
      setState("done");
      track("newsletter_signup");
    } else {
      setState("error");
      setMessage(data.fields?.email ?? data.error ?? "Qualcosa è andato storto. Riprova.");
      ts.current?.reset();
      setToken(null);
    }
  };

  const inverse = tone === "inverse";
  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "done" ? (
        <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-4" role="status">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-inchiostro">
            <Check className="size-5" />
          </span>
          <div>
            <p className="font-semibold">Ci siamo quasi.</p>
            <p className={cn("mt-1 text-sm", inverse ? "text-[#A8BAC3]" : "text-fg-muted")}>Ti abbiamo inviato un’email: conferma l’iscrizione con un clic.</p>
          </div>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} exit={{ opacity: 0, y: -10 }} className="relative space-y-3" noValidate>
          <Honeypot value={hp} onChange={setHp} />
          <div className={cn("flex items-center gap-2 rounded-full border p-1.5 pl-5 transition-colors", inverse ? "border-white/20 bg-white/5 focus-within:border-azzurro" : "border-line bg-surface focus-within:border-brand")}>
            <label htmlFor="nl-email" className="sr-only">
              Email
            </label>
            <input
              id="nl-email"
              type="email"
              required
              autoComplete="email"
              placeholder="La tua email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn("min-w-0 flex-1 bg-transparent py-2 text-[0.95rem] outline-none", inverse ? "placeholder:text-[#8FA2AB]" : "placeholder:text-fg-subtle")}
            />
            <button
              type="submit"
              disabled={state === "loading"}
              aria-label="Iscriviti alla newsletter"
              className={cn(
                "group grid size-11 shrink-0 place-items-center rounded-full transition-transform duration-500 active:scale-95 disabled:opacity-60",
                inverse ? "bg-azzurro text-inchiostro" : "bg-fg text-bg"
              )}
            >
              {state === "loading" ? (
                <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              ) : (
                <ArrowRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5" />
              )}
            </button>
          </div>
          <TurnstileField ref={ts} onToken={setToken} action="newsletter" />
          {state === "error" && (
            <p role="alert" className="text-sm font-medium text-danger">
              {message}
            </p>
          )}
          <p className={cn("text-xs leading-relaxed", inverse ? "text-[#8FA2AB]" : "text-fg-subtle")}>
            Una email al mese, niente spam. Iscrivendoti accetti l’
            <Link href="/privacy" className="underline underline-offset-2">
              informativa privacy
            </Link>
            . Puoi cancellarti in qualsiasi momento.
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
