import Link from "next/link";
import { ArrowRight, Download, Plus, Search, X } from "lucide-react";
import { BookingActions } from "@/components/admin/BookingActions";
import { Card, DownloadLink, PageHeader, PaymentBadge, SOURCE_LABEL, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { expireStaleHolds, getBooking, listBookings } from "@/lib/data/bookings";
import { formatDateShort, formatDateTime, formatDateWeekday } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const STATUSES = [
  ["", "Tutte"],
  ["confirmed", "Confermate"],
  ["pending", "In attesa"],
  ["blocked", "Blocchi"],
  ["cancelled", "Annullate"],
  ["expired", "Scadute"],
] as const;

export default async function BookingsAdmin({ searchParams }: PageProps<"/admin/prenotazioni">) {
  await requireAdmin();
  await expireStaleHolds();
  const sp = await searchParams;
  const status = one(sp.stato) ?? "";
  const q = (one(sp.q) ?? "").slice(0, 80);
  const id = one(sp.id);
  const [list, selected] = await Promise.all([
    listBookings({ status: status || undefined, q: q || undefined, limit: 300 }),
    id && /^[0-9a-f-]{36}$/.test(id) ? getBooking(id) : Promise.resolve(null),
  ]);
  const qs = (o: Record<string, string>) => {
    const p = new URLSearchParams({ ...(status ? { stato: status } : {}), ...(q ? { q } : {}), ...o });
    return `?${p.toString()}`;
  };

  const statusHref = (v: string) => {
    const p = new URLSearchParams({ ...(v ? { stato: v } : {}), ...(q ? { q } : {}) }).toString();
    return `/admin/prenotazioni${p ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Prenotazioni"
        description="Prenotazioni dal sito, manuali, blocchi del proprietario e canali collegati a CORE829."
        actions={
          <>
            <DownloadLink href="/admin/export/prenotazioni">
              <Download className="size-4" /> CSV
            </DownloadLink>
            <Link href="/admin/prenotazioni/nuova" className="inline-flex h-10 items-center gap-2 rounded-full bg-fg px-4 text-sm font-semibold text-bg">
              <Plus className="size-4" /> Nuova prenotazione o blocco
            </Link>
          </>
        }
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto scrollbar-none">
          {STATUSES.map(([v, l]) => (
            <Link key={v} href={statusHref(v)} className={cn("shrink-0 rounded-full px-3.5 py-2 text-sm font-medium", status === v ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/5")}>
              {l}
            </Link>
          ))}
        </div>
        <form className="relative" action="/admin/prenotazioni">
          {status && <input type="hidden" name="stato" value={status} />}
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fg-subtle" />
          <input name="q" defaultValue={q} placeholder="Cerca nome, email, riferimento" maxLength={80} className="h-10 w-full rounded-full border border-line bg-bg pr-4 pl-10 text-sm outline-none focus:border-brand lg:w-80" />
        </form>
      </div>

      <div className={cn("grid gap-6", selected && "xl:grid-cols-[1fr_26rem]")}>
        <Card className="overflow-hidden p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead className="border-b border-line text-left text-xs text-fg-subtle">
                <tr>
                  {["Ospite", "Residenza", "Soggiorno", "Stato", "Pagamento", "Origine", "Totale"].map((h) => (
                    <th key={h} className={cn("px-4 py-3 font-semibold", h === "Totale" && "text-right")}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-fg-subtle">
                      Nessuna prenotazione trovata.
                    </td>
                  </tr>
                )}
                {list.map((b) => (
                  <tr key={b.id} className={cn("transition-colors hover:bg-fg/[0.02]", selected?.id === b.id && "bg-brand-mist")}>
                    <td className="px-4 py-3">
                      <Link href={qs({ id: b.id })} scroll={false} className="flex items-center gap-2 font-semibold hover:underline">
                        {!b.seenByAdmin && <span className="size-2 rounded-full bg-brand" aria-label="Nuova" />}
                        {b.guestName}
                      </Link>
                      <span className="text-xs text-fg-subtle">{b.reference}</span>
                    </td>
                    <td className="px-4 py-3 text-fg-muted">{b.apartmentName}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                      {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} <span className="text-fg-subtle">· {b.nights}n</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3"><PaymentBadge status={b.paymentStatus} /></td>
                    <td className="px-4 py-3 text-fg-muted">{SOURCE_LABEL[b.source]}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{b.totalCents ? formatEuro(b.totalCents) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {selected && (
          <aside className="xl:sticky xl:top-28 xl:self-start">
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">{selected.reference}</p>
                  <h2 className="display mt-1 text-3xl">{selected.guestName}</h2>
                </div>
                <Link href={qs({})} scroll={false} aria-label="Chiudi dettaglio" className="grid size-9 place-items-center rounded-full hover:bg-fg/5">
                  <X className="size-4" />
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={selected.status} />
                <PaymentBadge status={selected.paymentStatus} />
                <Link href={`/admin/prenotazioni/${selected.id}`} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-fg px-3 text-xs font-semibold text-bg">
                  Apri scheda <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <dl className="mt-5 space-y-2.5 text-sm">
                {[
                  ["Residenza", selected.apartmentName],
                  ["Arrivo", formatDateWeekday(selected.checkIn)],
                  ["Partenza", formatDateWeekday(selected.checkOut)],
                  ["Notti · ospiti", `${selected.nights} · ${selected.guests}`],
                  ["Email", selected.guestEmail],
                  ["Telefono", selected.guestPhone ?? "—"],
                  ["Soggiorno", formatEuro(selected.accommodationCents)],
                  ["Pulizie", formatEuro(selected.cleaningCents)],
                  ["Totale", formatEuro(selected.totalCents)],
                  ["Origine", SOURCE_LABEL[selected.source]],
                  ["Sessione pagamento", selected.checkoutSessionId ?? "—"],
                  ["Creata", formatDateTime(selected.createdAt)],
                  ...(selected.status === "pending" && selected.expiresAt ? [["Blocco date fino a", formatDateTime(selected.expiresAt)]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line pb-2.5">
                    <dt className="shrink-0 text-fg-muted">{k}</dt>
                    <dd className="truncate text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {selected.notes && <p className="mt-4 rounded-2xl bg-brand-mist p-4 text-sm whitespace-pre-wrap">{selected.notes}</p>}
              <div className="mt-6">
                <BookingActions id={selected.id} status={selected.status} paymentStatus={selected.paymentStatus} seen={selected.seenByAdmin} />
              </div>
            </Card>
          </aside>
        )}
      </div>
    </>
  );
}
