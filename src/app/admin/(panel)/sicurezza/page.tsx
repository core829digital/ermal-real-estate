import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AttackLab } from "@/components/admin/AttackLab";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, iso } from "@/lib/db/client";
import { formatDateTime } from "@/lib/dates";
import { databaseMode, env, isDemo, paymentsMode } from "@/lib/env";
import { cn } from "@/lib/utils";

type Sec = { id: string; kind: string; severity: "info" | "warning" | "critical"; ip: string | null; path: string | null; detail: Record<string, unknown>; created_at: unknown };
type Wh = { id: string; type: string; status: string; detail: string | null; received_at: unknown };
type Int = { id: string; direction: string; event: string; target: string; status: string; signature: string; created_at: unknown };

const SEV = { info: "bg-fg/8 text-fg-muted", warning: "bg-warning/15 text-warning", critical: "bg-danger/12 text-danger" } as const;
const SEV_L = { info: "Info", warning: "Avviso", critical: "Critico" } as const;

function detailText(d: Record<string, unknown>): string {
  return Object.entries(d ?? {})
    .map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join(" · ")
    .slice(0, 160);
}

export default async function SecurityPage() {
  await requireAdmin();
  const db = await getDb();
  const [events, webhooks, integrations, counts] = await Promise.all([
    db.query<Sec>(`SELECT id::text, kind, severity, ip, path, detail, created_at FROM security_events ORDER BY created_at DESC LIMIT 60`),
    db.query<Wh>(`SELECT id, type, status, detail, received_at FROM webhook_events ORDER BY received_at DESC LIMIT 30`),
    db.query<Int>(`SELECT id::text, direction, event, target, status, signature, created_at FROM integration_events ORDER BY created_at DESC LIMIT 20`),
    db.query<{ severity: string; n: number }>(`SELECT severity, count(*)::int AS n FROM security_events WHERE created_at > now() - interval '7 days' GROUP BY severity`),
  ]);
  const count = (s: string) => counts.find((c) => c.severity === s)?.n ?? 0;

  const config = [
    { label: "Segreto applicazione (APP_SECRET)", ok: !env.appSecretIsDemo, hint: "Firma token di preventivo, sessioni e link di gestione." },
    { label: "Firma webhook Stripe (STRIPE_WEBHOOK_SECRET)", ok: !env.stripe.webhookSecretIsDemo, hint: "Verifica HMAC-SHA256 dell'header Stripe-Signature." },
    { label: "IP allowlist webhook Stripe", ok: env.stripe.ipAllowlist === "enforce", hint: "Accetta solo gli IP pubblicati da Stripe." },
    { label: "Cloudflare Turnstile (chiavi reali)", ok: !env.turnstile.isTest, hint: "Anti-bot su prenotazioni, contatti, newsletter e login." },
    { label: "Database persistente (Neon)", ok: databaseMode === "neon", hint: "In demo i dati vivono in memoria e si azzerano al riavvio." },
    { label: "Pagamenti reali (Stripe)", ok: paymentsMode === "stripe", hint: "In demo il checkout è simulato, senza dati di carta." },
    { label: "Credenziali admin personalizzate", ok: !env.admin.isDemo, hint: "Impostare ADMIN_EMAIL e ADMIN_PASSWORD prima del lancio." },
  ];

  return (
    <>
      <PageHeader title="Sicurezza" description="Stato delle protezioni, registro degli eventi e laboratorio per verificare dal vivo la resistenza della pipeline dei pagamenti." />

      <div className="grid gap-4 sm:grid-cols-3">
        {(["critical", "warning", "info"] as const).map((s) => (
          <Card key={s}>
            <p className="text-xs text-fg-subtle">{SEV_L[s]} · ultimi 7 giorni</p>
            <p className={cn("display mt-1 text-5xl tabular-nums", s === "critical" && count(s) > 0 && "text-danger")}>{count(s)}</p>
          </Card>
        ))}
      </div>

      {isDemo && (
        <Card title="Laboratorio attacchi" className="mt-6">
          <AttackLab />
        </Card>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Configurazione" className="xl:col-span-1">
          <ul className="space-y-3">
            {config.map((c) => (
              <li key={c.label} className="flex gap-3">
                {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />}
                <div>
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="text-xs text-fg-subtle">{c.ok ? c.hint : `Modalità demo — ${c.hint}`}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Registro di sicurezza" className="overflow-hidden xl:col-span-2">
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-fg-subtle">
                  <th className="px-5 py-2.5 font-medium sm:pl-6">Quando</th>
                  <th className="px-3 py-2.5 font-medium">Livello</th>
                  <th className="px-3 py-2.5 font-medium">Evento</th>
                  <th className="px-3 py-2.5 font-medium">IP</th>
                  <th className="px-3 py-2.5 font-medium sm:pr-6">Dettagli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {events.map((e) => (
                  <tr key={e.id} className="align-top">
                    <td className="px-5 py-2.5 whitespace-nowrap text-fg-muted tabular-nums sm:pl-6">{formatDateTime(iso(e.created_at))}</td>
                    <td className="px-3 py-2.5"><span className={cn("rounded-full px-2 py-0.5 text-[0.65rem] font-semibold", SEV[e.severity])}>{SEV_L[e.severity]}</span></td>
                    <td className="px-3 py-2.5"><code className="text-xs">{e.kind}</code>{e.path && <span className="block text-xs text-fg-subtle">{e.path}</span>}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-fg-muted">{e.ip ?? "—"}</td>
                    <td className="max-w-[22rem] px-3 py-2.5 text-xs break-words text-fg-muted sm:pr-6">{detailText(e.detail)}</td>
                  </tr>
                ))}
                {events.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-fg-muted">Nessun evento registrato.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Webhook Stripe ricevuti (idempotenza)">
          <ul className="divide-y divide-line">
            {webhooks.map((w) => (
              <li key={w.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{w.type}</p>
                  <p className="truncate font-mono text-xs text-fg-subtle">{w.id}</p>
                  {w.detail && <p className="text-xs text-fg-muted">{w.detail}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <span className={cn("rounded-full px-2 py-0.5 text-[0.65rem] font-semibold", w.status === "processed" ? "bg-success/12 text-success" : w.status === "failed" ? "bg-danger/12 text-danger" : "bg-fg/8 text-fg-muted")}>{w.status}</span>
                  <p className="mt-1 text-xs text-fg-subtle tabular-nums">{formatDateTime(iso(w.received_at))}</p>
                </div>
              </li>
            ))}
            {webhooks.length === 0 && <li className="py-8 text-center text-sm text-fg-muted">Nessun webhook ancora.</li>}
          </ul>
        </Card>
        <Card title="Integrazione bookings.core829.net (eventi firmati)">
          <ul className="divide-y divide-line">
            {integrations.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">
                    <span className="mr-1.5 text-fg-subtle">{i.direction === "outbound" ? "→" : "←"}</span>
                    {i.event}
                  </p>
                  <p className="truncate font-mono text-xs text-fg-subtle" title={i.signature}>{i.signature.slice(0, 48)}…</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="rounded-full bg-fg/8 px-2 py-0.5 text-[0.65rem] font-semibold text-fg-muted">{i.status}</span>
                  <p className="mt-1 text-xs text-fg-subtle tabular-nums">{formatDateTime(iso(i.created_at))}</p>
                </div>
              </li>
            ))}
            {integrations.length === 0 && <li className="py-8 text-center text-sm text-fg-muted">Nessun evento di integrazione.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
