"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, ShieldCheck, ShieldX } from "lucide-react";
import { simulateAttack, type AttackKind } from "@/app/admin/actions";
import { WebhookChecks, type CheckItem } from "@/components/checkout/WebhookChecks";
import { cn } from "@/lib/utils";

const SCENARIOS: { kind: AttackKind; title: string; desc: string; expect: "accept" | "reject" }[] = [
  { kind: "valid", title: "Evento legittimo", desc: "Firma corretta, IP Stripe, timestamp fresco, importo esatto.", expect: "accept" },
  { kind: "bad_signature", title: "Firma falsificata", desc: "Stripe-Signature calcolata con un segreto sbagliato.", expect: "reject" },
  { kind: "foreign_ip", title: "IP non Stripe", desc: "Richiesta firmata ma da un IP fuori allowlist.", expect: "reject" },
  { kind: "replay", title: "Replay attack", desc: "Evento valido ri-inviato dopo un'ora.", expect: "reject" },
  { kind: "duplicate", title: "Evento duplicato", desc: "Stesso evento consegnato due volte (idempotenza).", expect: "accept" },
  { kind: "tampered_amount", title: "Importo manomesso", desc: "Firma valida, ma l'importo pagato non corrisponde.", expect: "reject" },
  { kind: "core829_bad_signature", title: "Integrazione CORE829 falsa", desc: "Blocco calendario con X-Core829-Signature contraffatta.", expect: "reject" },
];

type Result = { status: number; outcome: string; checks: CheckItem[] };

export function AttackLab() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [running, setRunning] = useState<AttackKind | null>(null);
  const [result, setResult] = useState<{ kind: AttackKind; r: Result; run: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (kind: AttackKind) => {
    setRunning(kind);
    setError(null);
    start(async () => {
      const res = await simulateAttack(kind);
      setRunning(null);
      if (!res.ok) return setError(res.error);
      setResult((prev) => ({ kind, r: res.data as Result, run: (prev?.run ?? 0) + 1 }));
      router.refresh();
    });
  };

  const ok = result ? result.r.status < 400 : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {SCENARIOS.map((s) => (
          <li key={s.kind}>
            <button
              type="button"
              onClick={() => run(s.kind)}
              disabled={pending}
              className={cn(
                "group h-full w-full rounded-2xl border border-line p-4 text-left transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft disabled:pointer-events-none",
                result?.kind === s.kind && "border-brand ring-1 ring-brand"
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold">{s.title}</span>
                {running === s.kind && <Loader2 className="size-4 shrink-0 animate-spin text-fg-subtle" />}
              </span>
              <span className="mt-1 block text-xs text-fg-muted">{s.desc}</span>
              <span className={cn("mt-2.5 inline-flex items-center gap-1.5 text-[0.65rem] font-semibold tracking-[0.08em] uppercase", s.expect === "accept" ? "text-success" : "text-danger")}>
                <span className="size-1.5 rounded-full bg-current" aria-hidden />
                Atteso: {s.expect === "accept" ? "accettato" : "rifiutato"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="rounded-3xl border border-line bg-bg-elev p-5" aria-live="polite">
        {error && <p className="text-sm text-danger">{error}</p>}
        {!result && !error && (
          <div className="grid h-full min-h-56 place-items-center text-center text-sm text-fg-muted">
            <p>Scegli uno scenario: l&apos;evento attraversa la <strong className="text-fg">stessa pipeline</strong> che riceverà i webhook reali di Stripe.</p>
          </div>
        )}
        {result && (
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className={cn("grid size-10 place-items-center rounded-full", ok ? "bg-success/12 text-success" : "bg-danger/12 text-danger")}>
                {ok ? <ShieldCheck className="size-5" /> : <ShieldX className="size-5" />}
              </span>
              <div>
                <p className="font-semibold" data-outcome>{result.r.outcome}</p>
                <p className="text-xs text-fg-subtle">Risposta HTTP {result.r.status}</p>
              </div>
            </div>
            <WebhookChecks key={result.run} checks={result.r.checks} compact />
          </div>
        )}
      </div>
    </div>
  );
}
