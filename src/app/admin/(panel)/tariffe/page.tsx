import { RateRuleActions, RateRuleForm } from "@/components/admin/RateRules";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listApartments } from "@/lib/data/apartments";
import { listRateRules, type RateRuleRow } from "@/lib/data/rates";
import { diffDays, formatDateShort, todayInRome } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { cn, plural } from "@/lib/utils";

function effect(r: RateRuleRow): string {
  if (r.kind === "fixed") return `${formatEuro(r.value)} a notte`;
  return `${r.value > 0 ? "+" : "−"}${Math.abs(r.value)}%`;
}

export default async function RatesPage() {
  await requireAdmin();
  const today = todayInRome();
  const [rules, apartments] = await Promise.all([listRateRules(), listApartments()]);
  const state = (r: RateRuleRow) => (!r.active ? "off" : r.end < today ? "past" : r.start <= today ? "now" : "next");
  const LABEL = { now: "In corso", next: "Programmata", past: "Conclusa", off: "Disattivata" } as const;
  const TONE = { now: "bg-success/12 text-success", next: "bg-brand/15 text-brand-fg", past: "bg-fg/8 text-fg-muted", off: "bg-fg/8 text-fg-subtle" } as const;
  const sorted = [...rules].sort((a, b) => {
    const o = { now: 0, next: 1, off: 2, past: 3 };
    return o[state(a)] - o[state(b)] || (a.start < b.start ? -1 : 1);
  });

  return (
    <>
      <PageHeader
        title="Tariffe e offerte"
        description={`Prezzi speciali per periodo: festività, eventi, offerte. Valgono subito per i nuovi preventivi sul sito, mai per le prenotazioni già fatte. Senza regole si applicano i prezzi della residenza (alta stagione: 1 giugno – 30 settembre e 20 dicembre – 6 gennaio).`}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_26rem]">
        <Card className="overflow-hidden p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="border-b border-line text-left text-xs text-fg-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tariffa</th>
                  <th className="px-4 py-3 font-semibold">Periodo</th>
                  <th className="px-4 py-3 font-semibold">Effetto</th>
                  <th className="px-4 py-3 font-semibold">Stato</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    <span className="sr-only">Azioni</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-fg-subtle">
                      Nessuna tariffa speciale: valgono i prezzi standard.
                    </td>
                  </tr>
                )}
                {sorted.map((r) => {
                  const s = state(r);
                  return (
                    <tr key={r.id} className={cn(s === "past" || s === "off" ? "text-fg-muted" : undefined)}>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-fg">{r.name}</span>
                        <span className="block text-xs text-fg-subtle">{r.apartmentName ?? "Tutte le residenze"}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDateShort(r.start)} → {formatDateShort(r.end)}
                        <span className="block text-xs text-fg-subtle">{plural(diffDays(r.start, r.end) + 1, "notte", "notti")}</span>
                      </td>
                      <td className={cn("px-4 py-3 font-semibold tabular-nums", r.kind === "percent" && r.value < 0 ? "text-success" : undefined)}>{effect(r)}</td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[0.7rem] font-semibold", TONE[s])}>{LABEL[s]}</span>
                      </td>
                      <td className="px-4 py-3">
                        <RateRuleActions id={r.id} active={r.active} name={r.name} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-3 text-xs text-fg-subtle">
            Se due tariffe si sovrappongono vince quella dedicata alla singola residenza, poi la più recente. Il nome compare nel dettaglio del preventivo dell&apos;ospite.
          </p>
        </Card>
        <aside className="xl:sticky xl:top-28 xl:self-start">
          <Card title="Nuova tariffa">
            <RateRuleForm apartments={apartments.map((a) => ({ id: a.id, name: a.name, baseCents: a.basePriceCents, highCents: a.highSeasonPriceCents }))} />
          </Card>
        </aside>
      </div>
    </>
  );
}
