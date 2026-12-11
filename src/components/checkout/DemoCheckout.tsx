"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CreditCard, ShieldAlert } from "lucide-react";
import { postJson } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { WebhookChecks, type CheckItem } from "./WebhookChecks";

/**
 * Simulazione del pagamento (solo bozza demo).
 * Non raccoglie alcun dato di carta: l'esito viene scelto con un pulsante.
 * Il server genera l'evento in formato Stripe, lo FIRMA e lo fa passare
 * dalla stessa pipeline di verifica dei webhook reali.
 */
export function DemoCheckout({ sessionId, manageToken, cancelUrl }: { sessionId: string; manageToken: string; cancelUrl: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"success" | "failure" | null>(null);
  const [checks, setChecks] = useState<CheckItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"success" | "failure" | null>(null);

  const run = async (o: "success" | "failure") => {
    setBusy(o);
    setError(null);
    const { ok, data } = await postJson<{ checks: CheckItem[]; outcome: string }>("/api/demo/checkout", { sessionId, outcome: o });
    setBusy(null);
    if (data.checks) setChecks(data.checks);
    if (!ok && !data.checks) {
      setError(data.error ?? "Errore inatteso");
      return;
    }
    setOutcome(o);
    const delay = (data.checks?.length ?? 6) * 180 + 1400;
    window.setTimeout(() => {
      if (o === "success") router.push(`/prenotazione/${manageToken}?esito=pagato`);
    }, delay);
  };

  return (
    <div className="space-y-6">
      {!outcome ? (
        <>
          <div className="rounded-2xl border border-dashed border-line-strong bg-bg p-5">
            <div className="flex items-center gap-3">
              <CreditCard className="size-5 text-brand-fg" />
              <p className="font-semibold">Scegli l’esito del pagamento simulato</p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              In questa bozza non viene richiesta né salvata alcuna carta. In produzione questo passaggio è gestito interamente da Stripe Checkout.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="primary" size="lg" loading={busy === "success"} disabled={Boolean(busy)} onClick={() => run("success")}>
              Simula pagamento riuscito
            </Button>
            <Button variant="outline" size="lg" loading={busy === "failure"} disabled={Boolean(busy)} onClick={() => run("failure")}>
              Simula pagamento rifiutato
            </Button>
          </div>
          <a href={cancelUrl} className="block text-center text-sm text-fg-muted underline underline-offset-4 hover:text-fg">
            Annulla e torna alla residenza
          </a>
        </>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-semibold">
            {outcome === "success" ? "Webhook firmato ricevuto: verifica in corso…" : "Pagamento rifiutato: evento verificato e registrato."}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          <ShieldAlert className="size-4" /> {error}
        </p>
      )}
      {checks && (
        <div>
          <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-fg-subtle uppercase">Controlli di sicurezza sul webhook</p>
          <WebhookChecks checks={checks} />
          {outcome === "failure" && (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setOutcome(null);
                  setChecks(null);
                }}
              >
                Riprova il pagamento
              </Button>
              <a href={cancelUrl} className="text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg">
                Annulla prenotazione
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
