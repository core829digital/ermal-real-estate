import Link from "next/link";
import { Download } from "lucide-react";
import { Card, DownloadLink, PageHeader, SOURCE_LABEL } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { kpi, yearReport, type ReportRow } from "@/lib/data/operations";
import { todayInRome } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const pct = (x: number) => `${Math.round(x * 100)}%`;

function Table({ rows, first, current }: { rows: ReportRow[]; first: string; current?: string }) {
  const total = rows.reduce((s, r) => ({ nightsSold: s.nightsSold + r.nightsSold, capacityNights: s.capacityNights + r.capacityNights, revenueCents: s.revenueCents + r.revenueCents }), { nightsSold: 0, capacityNights: 0, revenueCents: 0 });
  const t = kpi(total);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-sm">
        <thead className="border-b border-line text-left text-xs text-fg-subtle">
          <tr>
            <th className="py-3 pr-3 font-semibold">{first}</th>
            <th className="w-[30%] py-3 pr-3 font-semibold">Occupazione</th>
            <th className="py-3 pr-3 text-right font-semibold">Notti vendute</th>
            <th className="py-3 pr-3 text-right font-semibold">Ricavo camere</th>
            <th className="py-3 pr-3 text-right font-semibold" title="Prezzo medio per notte venduta">ADR</th>
            <th className="py-3 text-right font-semibold" title="Ricavo per notte disponibile">RevPAR</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => {
            const k = kpi(r);
            return (
              <tr key={r.key} className={cn(r.key === current && "bg-brand-mist/60")}>
                <td className="py-2.5 pr-3 font-medium">{r.label}</td>
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-fg/8">
                      <div className="h-full rounded-full bg-brand" style={{ width: pct(Math.min(1, k.occupancy)) }} />
                    </div>
                    <span className="w-10 text-right tabular-nums">{pct(k.occupancy)}</span>
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-right tabular-nums">
                  {r.nightsSold} <span className="text-fg-subtle">/ {r.capacityNights}</span>
                </td>
                <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{formatEuro(r.revenueCents)}</td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{k.adrCents ? formatEuro(k.adrCents) : "—"}</td>
                <td className="py-2.5 text-right tabular-nums">{k.revparCents ? formatEuro(k.revparCents) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-line-strong font-semibold">
          <tr>
            <td className="py-3 pr-3">Totale</td>
            <td className="py-3 pr-3 text-right tabular-nums">{pct(t.occupancy)}</td>
            <td className="py-3 pr-3 text-right tabular-nums">{total.nightsSold}</td>
            <td className="py-3 pr-3 text-right tabular-nums">{formatEuro(total.revenueCents)}</td>
            <td className="py-3 pr-3 text-right tabular-nums">{t.adrCents ? formatEuro(t.adrCents) : "—"}</td>
            <td className="py-3 text-right tabular-nums">{t.revparCents ? formatEuro(t.revparCents) : "—"}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default async function ReportPage({ searchParams }: PageProps<"/admin/report">) {
  await requireAdmin();
  const today = todayInRome();
  const thisYear = +today.slice(0, 4);
  const years = [thisYear - 1, thisYear, thisYear + 1];
  const raw = Number((await searchParams).anno);
  const year = years.includes(raw) ? raw : thisYear;
  const r = await yearReport(year);
  const total = r.months.reduce((s, m) => ({ nightsSold: s.nightsSold + m.nightsSold, capacityNights: s.capacityNights + m.capacityNights, revenueCents: s.revenueCents + m.revenueCents }), { nightsSold: 0, capacityNights: 0, revenueCents: 0 });
  const k = kpi(total);
  const sourceTotal = r.sources.reduce((s, x) => s + x.revenueCents, 0);

  const tiles = [
    ["Ricavo camere", formatEuro(total.revenueCents), "Pulizie e tassa di soggiorno escluse"],
    ["Occupazione", pct(k.occupancy), `${total.nightsSold} notti vendute su ${total.capacityNights}`],
    ["ADR", k.adrCents ? formatEuro(k.adrCents) : "—", "Prezzo medio per notte venduta"],
    ["RevPAR", k.revparCents ? formatEuro(k.revparCents) : "—", "Ricavo per notte disponibile"],
    ["Durata media", r.avgStayNights ? `${r.avgStayNights.toFixed(1).replace(".", ",")} notti` : "—", "Soggiorni confermati"],
    ["Anticipo medio", r.avgLeadDays ? `${Math.round(r.avgLeadDays)} giorni` : "—", "Tra prenotazione e arrivo"],
  ];

  return (
    <>
      <PageHeader
        title="Report"
        description={`Indicatori dell'anno ${year}: le notti contano nel mese in cui si dorme, i ricavi di camera sono ripartiti per notte. Solo prenotazioni confermate; esclusi blocchi del proprietario.`}
        actions={
          <>
            <nav className="flex gap-1 rounded-full border border-line bg-bg p-1" aria-label="Anno">
              {years.map((y) => (
                <Link key={y} href={`/admin/report?anno=${y}`} aria-current={y === year ? "page" : undefined} className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums", y === year ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/5")}>
                  {y}
                </Link>
              ))}
            </nav>
            <DownloadLink href={`/admin/export/report?anno=${year}`}>
              <Download className="size-4" /> CSV
            </DownloadLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {tiles.map(([label, value, hint]) => (
          <div key={label} className="rounded-3xl border border-line bg-bg p-5">
            <p className="text-sm text-fg-muted">{label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-fg-subtle">{hint}</p>
          </div>
        ))}
      </div>

      <Card title="Mese per mese" className="mt-6">
        <Table rows={r.months} first="Mese" current={year === thisYear ? today.slice(0, 7) : undefined} />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Per residenza" className="xl:col-span-2">
          <Table rows={r.apartments} first="Residenza" />
        </Card>
        <Card title="Canali di vendita" action={<span className="text-xs text-fg-subtle">totale prenotazione · per arrivo</span>}>
          {r.sources.length === 0 ? (
            <p className="py-6 text-center text-sm text-fg-subtle">Nessuna prenotazione confermata.</p>
          ) : (
            <ul className="space-y-4">
              {r.sources.map((s) => (
                <li key={s.source}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-medium">{SOURCE_LABEL[s.source as keyof typeof SOURCE_LABEL] ?? s.source}</span>
                    <span className="tabular-nums">
                      {formatEuro(s.revenueCents)} <span className="text-fg-subtle">· {s.bookings}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-fg/8">
                    <div className="h-full rounded-full bg-brand" style={{ width: pct(sourceTotal ? s.revenueCents / sourceTotal : 0) }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 border-t border-line pt-3 text-sm text-fg-muted">
            Annullate nell&apos;anno: <b className="text-fg tabular-nums">{r.cancellations}</b>
          </p>
        </Card>
      </div>
    </>
  );
}
