"use client";

import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { track } from "@/components/analytics/consent";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Honeypot, Input, postJson, Textarea, inputClass } from "./fields";
import { TurnstileField } from "./TurnstileField";

const SUBJECTS = ["Informazioni su una residenza", "Soggiorno di gruppo o famiglia", "Eventi e occasioni speciali", "Esperienze e degustazioni", "Altro"];

export function ContactForm({ apartments }: { apartments: { slug: string; name: string }[] }) {
  const [v, setV] = useState({ name: "", email: "", phone: "", subject: SUBJECTS[0]!, apartment: "", message: "" });
  const [privacy, setPrivacy] = useState(false);
  const [hp, setHp] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const ts = useRef<TurnstileInstance | undefined>(undefined);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (v.name.trim().length < 2) errs.name = "Inserisci il tuo nome";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) errs.email = "Inserisci un’email valida";
    if (v.message.trim().length < 10) errs.message = "Scrivi almeno qualche parola (10 caratteri)";
    if (!privacy) errs.privacy = "È necessario accettare l’informativa privacy";
    if (!token) errs.turnstile = "Attendi il completamento della verifica anti-bot";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setState("loading");
    const { ok, data } = await postJson("/api/contact", {
      name: v.name,
      email: v.email,
      ...(v.phone ? { phone: v.phone } : {}),
      subject: v.subject,
      message: v.message,
      ...(v.apartment ? { apartment: v.apartment } : {}),
      privacy: true,
      turnstileToken: token,
      ...(hp ? { website: hp } : {}),
    });
    if (ok) {
      setState("done");
      track("generate_lead", { form: "contatti" });
      return;
    }
    setState("idle");
    ts.current?.reset();
    setToken(null);
    if (data.fields) setErrors(data.fields);
    setError(data.error ?? "Invio non riuscito. Riprova.");
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "done" ? (
        <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-line bg-surface p-10 text-center" role="status">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand text-inchiostro">
            <Check className="size-6" />
          </span>
          <p className="display mt-6 text-4xl">Messaggio ricevuto.</p>
          <p className="mx-auto mt-3 max-w-sm text-fg-muted">Ti risponderemo personalmente entro 24 ore. Ti abbiamo inviato una copia via email.</p>
        </motion.div>
      ) : (
        <motion.form key="f" exit={{ opacity: 0 }} onSubmit={submit} noValidate className="relative space-y-5 rounded-[2rem] border border-line bg-surface p-6 sm:p-10">
          <Honeypot value={hp} onChange={setHp} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome e cognome" htmlFor="c-name" error={errors.name}>
              <Input id="c-name" autoComplete="name" value={v.name} onChange={set("name")} maxLength={80} aria-invalid={Boolean(errors.name) || undefined} />
            </Field>
            <Field label="Email" htmlFor="c-email" error={errors.email}>
              <Input id="c-email" type="email" autoComplete="email" value={v.email} onChange={set("email")} maxLength={160} aria-invalid={Boolean(errors.email) || undefined} />
            </Field>
            <Field label="Telefono (facoltativo)" htmlFor="c-phone" error={errors.phone}>
              <Input id="c-phone" type="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} maxLength={30} />
            </Field>
            <Field label="Residenza di interesse" htmlFor="c-apt">
              <select id="c-apt" className={inputClass} value={v.apartment} onChange={set("apartment")}>
                <option value="">Nessuna in particolare</option>
                {apartments.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Argomento" htmlFor="c-subject" error={errors.subject}>
            <select id="c-subject" className={inputClass} value={v.subject} onChange={set("subject")}>
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Messaggio" htmlFor="c-message" error={errors.message}>
            <Textarea id="c-message" value={v.message} onChange={set("message")} maxLength={2000} aria-invalid={Boolean(errors.message) || undefined} placeholder="Date indicative, numero di ospiti, domande…" />
          </Field>
          <Checkbox id="c-privacy" checked={privacy} onChange={setPrivacy} error={errors.privacy}>
            Acconsento al trattamento dei dati per ricevere una risposta, come descritto nell’
            <Link href="/privacy" className="font-medium text-brand-fg underline underline-offset-2">
              informativa privacy
            </Link>
            .
          </Checkbox>
          <TurnstileField ref={ts} onToken={setToken} action="contact" />
          {errors.turnstile && <p className="text-[0.8rem] font-medium text-danger">{errors.turnstile}</p>}
          {error && (
            <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" loading={state === "loading"} arrow className="w-full sm:w-auto">
            Invia messaggio
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
