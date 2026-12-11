"use client";

import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Lock, Minus, Plus, ShieldCheck } from "lucide-react";
import { track } from "@/components/analytics/consent";
import { Checkbox, Field, Honeypot, Input, postJson, Textarea } from "@/components/forms/fields";
import { TurnstileField } from "@/components/forms/TurnstileField";
import { Button } from "@/components/ui/Button";
import { diffDays, formatDateWeekday } from "@/lib/dates";
import { formatEuro, type Quote } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { AvailabilityCalendar } from "./AvailabilityCalendar";

interface Props {
  slug: string;
  name: string;
  maxGuests: number;
  minNights: number;
  fromCents: number;
  initial?: { checkIn?: string; checkOut?: string; guests?: number };
  paymentsDemo: boolean;
}

type Step = "dates" | "details";

export function BookingWidget({ slug, name, maxGuests, minNights, fromCents, initial, paymentsDemo }: Props) {
  const [checkIn, setCheckIn] = useState<string | null>(initial?.checkIn ?? null);
  const [checkOut, setCheckOut] = useState<string | null>(initial?.checkOut ?? null);
  const [guests, setGuests] = useState(Math.min(initial?.guests ?? 2, maxGuests));
  // Preventivo legato alla richiesta che l'ha generato: se date/ospiti cambiano,
  // il risultato precedente decade da solo (nessun reset sincrono, nessuna race).
  const quoteKey = checkIn && checkOut ? `${checkIn}|${checkOut}|${guests}` : null;
  const [quoteRes, setQuoteRes] = useState<{ key: string; quote: Quote | null; token: string | null; error: string | null } | null>(null);
  const current = quoteRes && quoteRes.key === quoteKey ? quoteRes : null;
  const quote = current?.quote ?? null;
  const quoteToken = current?.token ?? null;
  const quoteError = current?.error ?? null;
  const quoting = quoteKey !== null && current === null;
  const [step, setStep] = useState<Step>("dates");

  // dati ospite
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const [privacy, setPrivacy] = useState(false);
  const [hp, setHp] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const ts = useRef<TurnstileInstance | undefined>(undefined);

  // Preventivo dal server ad ogni cambio di date/ospiti (mai calcolato nel browser).
  useEffect(() => {
    if (!quoteKey || !checkIn || !checkOut) return;
    let cancelled = false;
    postJson<{ quote: Quote; token: string }>("/api/quote", { apartment: slug, checkIn, checkOut, guests }).then(({ ok, data }) => {
      if (cancelled) return;
      if (ok) {
        setQuoteRes({ key: quoteKey, quote: data.quote, token: data.token, error: null });
        track("view_quote", { apartment: slug, nights: data.quote.nights, value: data.quote.totalCents / 100 });
      } else {
        setQuoteRes({ key: quoteKey, quote: null, token: null, error: data.error ?? "Date non disponibili" });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [quoteKey, slug, checkIn, checkOut, guests]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Inserisci nome e cognome";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = "Inserisci un’email valida";
    if (!privacy) errs.privacy = "È necessario accettare l’informativa privacy";
    if (!token) errs.turnstile = "Attendi il completamento della verifica anti-bot";
    setErrors(errs);
    if (Object.keys(errs).length || !quoteToken || !checkIn || !checkOut) return;

    setSubmitting(true);
    const { ok, data } = await postJson<{ checkoutUrl: string; reference: string; quote?: Quote; token?: string }>(
      "/api/bookings",
      {
        apartment: slug,
        checkIn,
        checkOut,
        guests,
        name: form.name,
        email: form.email,
        ...(form.phone ? { phone: form.phone } : {}),
        ...(form.notes ? { notes: form.notes } : {}),
        privacy: true,
        turnstileToken: token,
        ...(hp ? { website: hp } : {}),
      },
      // Firma del preventivo nell'header: il server verifica che date, ospiti e
      // totale non siano stati manomessi tra preventivo e prenotazione.
      { "x-quote-signature": quoteToken }
    );
    if (ok) {
      track("begin_checkout", { apartment: slug, value: (quote?.totalCents ?? 0) / 100, currency: "EUR" });
      window.location.assign(data.checkoutUrl);
      return;
    }
    setSubmitting(false);
    ts.current?.reset();
    setToken(null);
    if (data.fields) setErrors(data.fields);
    if (data.code === "price_changed" && data.quote && data.token && quoteKey) setQuoteRes({ key: quoteKey, quote: data.quote, token: data.token, error: null });
    if (data.code === "quote_invalid" || data.code === "unavailable") setStep("dates");
    setSubmitError(data.error ?? "Si è verificato un errore. Riprova.");
  };

  const nights = checkIn && checkOut ? diffDays(checkIn, checkOut) : 0;

  return (
    <div className="rounded-[2rem] border border-line bg-surface p-5 shadow-lift sm:p-7">
      <div className="flex items-baseline justify-between gap-3">
        <p>
          <span className="display text-4xl">{quote ? formatEuro(quote.totalCents) : formatEuro(fromCents)}</span>
          <span className="ml-1.5 text-sm text-fg-muted">{quote ? `per ${nights} ${nights === 1 ? "notte" : "notti"}` : "/ notte, a partire da"}</span>
        </p>
        <span className="hidden items-center gap-1.5 text-xs text-fg-subtle sm:inline-flex">
          <ShieldCheck className="size-3.5 text-success" /> Pagamento sicuro
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === "dates" ? (
          <motion.div key="dates" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.35 }}>
            <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-line">
              <div className="border-r border-line px-4 py-3">
                <p className="text-[0.64rem] font-semibold tracking-[0.16em] text-fg-subtle uppercase">Arrivo</p>
                <p className="mt-0.5 text-sm font-semibold">{checkIn ? formatDateWeekday(checkIn) : "—"}</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[0.64rem] font-semibold tracking-[0.16em] text-fg-subtle uppercase">Partenza</p>
                <p className="mt-0.5 text-sm font-semibold">{checkOut ? formatDateWeekday(checkOut) : "—"}</p>
              </div>
            </div>

            <div className="mt-5">
              <AvailabilityCalendar
                slug={slug}
                checkIn={checkIn}
                checkOut={checkOut}
                months={1}
                onChange={(ci, co) => {
                  setCheckIn(ci);
                  setCheckOut(co);
                }}
              />
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl border border-line px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Ospiti</p>
                <p className="text-xs text-fg-subtle">massimo {maxGuests}</p>
              </div>
              <div className="flex items-center gap-3">
                <button type="button" aria-label="Meno ospiti" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg/5 disabled:opacity-30">
                  <Minus className="size-4" />
                </button>
                <span className="w-5 text-center font-semibold tabular-nums" aria-live="polite">
                  {guests}
                </span>
                <button type="button" aria-label="Più ospiti" onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} disabled={guests >= maxGuests} className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg/5 disabled:opacity-30">
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {(quote || quoteError || quoting) && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
                    {quoteError ? (
                      <p role="alert" className="font-medium text-danger">
                        {quoteError}
                      </p>
                    ) : quote ? (
                      <>
                        <Row label={`Soggiorno · ${quote.nights} ${quote.nights === 1 ? "notte" : "notti"}`} value={formatEuro(quote.accommodationCents)} />
                        {quote.breakdown.some((n) => n.high) && <p className="-mt-1 text-xs text-fg-subtle">Include {quote.breakdown.filter((n) => n.high).length} notti in alta stagione</p>}
                        {[...new Set(quote.breakdown.map((n) => n.rule).filter(Boolean))].map((name) => {
                          const n = quote.breakdown.filter((x) => x.rule === name).length;
                          return (
                            <p key={name} className="-mt-1 text-xs font-medium text-brand-fg">
                              Tariffa «{name}» applicata a {n} {n === 1 ? "notte" : "notti"}
                            </p>
                          );
                        })}
                        <Row label="Pulizie finali" value={formatEuro(quote.cleaningCents)} />
                        <Row label="Totale da pagare online" value={formatEuro(quote.totalCents)} strong />
                        <p className="text-xs text-fg-subtle">Tassa di soggiorno da saldare in struttura: {formatEuro(quote.touristTaxCents)}</p>
                      </>
                    ) : (
                      <p className="text-fg-subtle">Calcolo del preventivo…</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button type="button" variant="primary" size="lg" className="mt-6 w-full" disabled={!quote || quoting} onClick={() => setStep("details")} arrow>
              {quote ? "Continua" : `Seleziona le date (min. ${minNights} notti)`}
            </Button>
          </motion.div>
        ) : (
          <motion.form key="details" onSubmit={submit} noValidate initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.35 }} className="relative mt-6 space-y-4">
            <button type="button" onClick={() => setStep("dates")} className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg">
              <ArrowLeft className="size-4" /> Modifica date
            </button>
            <div className="rounded-2xl bg-brand-mist px-4 py-3 text-sm">
              <p className="font-semibold">{name}</p>
              <p className="text-fg-muted">
                {checkIn && formatDateWeekday(checkIn)} → {checkOut && formatDateWeekday(checkOut)} · {guests} {guests === 1 ? "ospite" : "ospiti"}
              </p>
            </div>
            <Honeypot value={hp} onChange={setHp} />
            <Field label="Nome e cognome" htmlFor="bk-name" error={errors.name}>
              <Input id="bk-name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={Boolean(errors.name) || undefined} maxLength={80} />
            </Field>
            <Field label="Email" htmlFor="bk-email" error={errors.email} hint="Riceverai qui la conferma e il link per gestire la prenotazione.">
              <Input id="bk-email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={Boolean(errors.email) || undefined} maxLength={160} />
            </Field>
            <Field label="Telefono (facoltativo)" htmlFor="bk-phone" error={errors.phone}>
              <Input id="bk-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={30} />
            </Field>
            <Field label="Richieste particolari (facoltativo)" htmlFor="bk-notes" error={errors.notes}>
              <Textarea id="bk-notes" rows={3} className="min-h-24" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={800} />
            </Field>
            <Checkbox id="bk-privacy" checked={privacy} onChange={setPrivacy} error={errors.privacy}>
              Ho letto l’
              <Link href="/privacy" target="_blank" className="font-medium text-brand-fg underline underline-offset-2">
                informativa privacy
              </Link>{" "}
              e accetto le condizioni di prenotazione (cancellazione gratuita fino a 14 giorni dall’arrivo).
            </Checkbox>
            <TurnstileField ref={ts} onToken={setToken} action="booking" />
            {errors.turnstile && <p className="text-[0.8rem] font-medium text-danger">{errors.turnstile}</p>}
            {submitError && (
              <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
                {submitError}
              </p>
            )}
            {quote && <Row label="Totale da pagare ora" value={formatEuro(quote.totalCents)} strong />}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
              {submitting ? "Reindirizzamento al pagamento…" : "Vai al pagamento sicuro"}
            </Button>
            <p className="flex items-start gap-2 text-xs leading-relaxed text-fg-subtle">
              <Lock className="mt-0.5 size-3.5 shrink-0" />
              {paymentsDemo
                ? "Bozza dimostrativa: il pagamento è simulato, nessun addebito reale. In produzione si apre Stripe Checkout."
                : "Pagamento elaborato da Stripe. I dati della carta non transitano mai sui nostri server."}
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between", strong && "border-t border-line pt-3 text-base font-semibold")}>
      <span className={cn(!strong && "text-fg-muted")}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
