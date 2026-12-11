import Link from "next/link";
import { Download, Search } from "lucide-react";
import { Card, DownloadLink, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listGuests } from "@/lib/data/operations";
import { formatDateShort } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { cn, plural } from "@/lib/utils";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const SORTS = [
  ["recent", "Recenti"],
  ["spent", "Più spesa"],
  ["stays", "Più soggiorni"],
] as const;
type Sort = (typeof SORTS)[number][0];

export default async function GuestsPage({ searchParams }: PageProps<"/admin/ospiti">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (one(sp.q) ?? "").trim().slice(0, 80);
  const sort: Sort = SORTS.some(([k]) => k === one(sp.ordina)) ? (one(sp.ordina) as Sort) : "recent";
  const guests = await listGuests({ q: q || undefined, sort });
  const returning = guests.filter((g) => g.stays > 1).length;
  const href = (o: Record<string, string>) => `/admin/ospiti?${new URLSearchParams({ ...(q ? { q } : {}), ordina: sort, ...o })}`;

  return (
    <>
      <PageHeader
        title="Ospiti"
        description={`Chi ha soggiornato o soggiornerà da voi, raggruppato per email: ${plural(guests.length, "ospite", "ospiti")}, di cui ${returning} ${returning === 1 ? "tornato" : "tornati"} più di una volta. Solo prenotazioni confermate.`}
        actions={
          <DownloadLink href="/admin/export/ospiti">
            <Download className="size-4" /> Esporta CSV
          </DownloadLink>
        }
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1">
          {SORTS.map(([k, l]) => (
            <Link key={k} href={href({ ordina: k })} className={cn("rounded-full px-3.5 py-2 text-sm font-medium", sort === k ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/5")}>
              {l}
            </Link>
          ))}
        </div>
        <form className="relative" action="/admin/ospiti">
          <input type="hidden" name="ordina" value={sort} />
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle" />
          <input name="q" defaultValue={q} placeholder="Cerca nome o email" maxLength={80} className="h-10 w-full rounded-full border border-line bg-bg pr-4 pl-10 text-sm outline-none focus:border-brand lg:w-80" />
        </form>
      </div>

      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-sm">
            <thead className="border-b border-line text-left text-xs text-fg-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Ospite</th>
                <th className="px-4 py-3 text-right font-semibold">Soggiorni</th>
                <th className="px-4 py-3 text-right font-semibold">Notti</th>
                <th className="px-4 py-3 text-right font-semibold">Pagato</th>
                <th className="px-4 py-3 font-semibold">Ultimo / prossimo</th>
                <th className="px-4 py-3 font-semibold">Newsletter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {guests.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-fg-subtle">
                    Nessun ospite trovato.
                  </td>
                </tr>
              )}
              {guests.map((g) => (
                <tr key={g.key} className="hover:bg-fg/[0.02]">
                  <td className="px-4 py-3">
                    <Link href={`/admin/ospiti/${g.key}`} className="font-semibold hover:underline">
                      {g.name}
                    </Link>
                    {g.stays > 1 && <span className="ml-2 rounded-full bg-brand-mist px-2 py-0.5 text-[0.68rem] font-semibold text-brand-fg">Ritorno</span>}
                    <span className="block text-xs text-fg-subtle">{g.email}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{g.stays}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{g.nights}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{g.spentCents ? formatEuro(g.spentCents) : "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                    {formatDateShort(g.lastStay)}
                    {g.nextStay && <span className="ml-2 text-xs font-semibold text-brand-fg">→ {formatDateShort(g.nextStay)}</span>}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {g.newsletter === "confirmed" ? <span className="font-semibold text-success">Iscritto</span> : g.newsletter === "pending" ? <span className="text-warning">In attesa</span> : <span className="text-fg-subtle">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
