import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listApartments } from "@/lib/data/apartments";
import { expireStaleHolds, timeline } from "@/lib/data/bookings";
import { addDays, diffDays, formatMonth, isIsoDate, todayInRome, weekdayMon0 } from "@/lib/dates";
import { cn } from "@/lib/utils";

const DAYS = 35;
const TONE = {
  confirmed: "bg-[#3B6A82] text-white dark:bg-[#6093AC] dark:text-inchiostro",
  pending: "bg-warning/20 text-fg border border-dashed border-warning",
  blocked: "bg-[repeating-linear-gradient(135deg,var(--line-strong)_0_6px,transparent_6px_12px)] text-fg border border-line-strong",
} as const;

/** Planning: righe = residenze, colonne = giorni. Un clic su un giorno libero crea una prenotazione. */
export default async function PlanningPage({ searchParams }: PageProps<"/admin/calendario">) {
  await requireAdmin();
  await expireStaleHolds();
  const sp = await searchParams;
  const today = todayInRome();
  const start = typeof sp.da === "string" && isIsoDate(sp.da) ? sp.da : addDays(today, -3);
  const end = addDays(start, DAYS);
  const [apartments, bookings] = await Promise.all([listApartments({ includeInactive: true }), timeline(start, end)]);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const col = "minmax(2.4rem,1fr)";

  return (
    <>
      <PageHeader
        title="Calendario"
        description="Occupazione di tutte le residenze. Clicca su un giorno libero per registrare una prenotazione o bloccare le date."
        actions={
          <div className="flex items-center gap-2">
            <Link href={`?da=${addDays(start, -14)}`} aria-label="Indietro di due settimane" className="grid size-10 place-items-center rounded-full border border-line hover:bg-fg/5">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href="/admin/calendario" className="h-10 rounded-full border border-line px-4 text-sm leading-10 font-semibold hover:bg-fg/5">
              Oggi
            </Link>
            <Link href={`?da=${addDays(start, 14)}`} aria-label="Avanti di due settimane" className="grid size-10 place-items-center rounded-full border border-line hover:bg-fg/5">
              <ChevronRight className="size-4" />
            </Link>
          </div>
        }
      />
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="overflow-x-auto" data-lenis-prevent>
          <div className="min-w-[72rem]">
            <div className="grid border-b border-line text-center text-[0.68rem]" style={{ gridTemplateColumns: `11rem repeat(${DAYS}, ${col})` }}>
              <div className="sticky left-0 z-10 bg-bg px-4 py-2 text-left text-xs font-semibold">{formatMonth(start)}</div>
              {days.map((d) => (
                <div key={d} className={cn("border-l border-line py-2", weekdayMon0(d) >= 5 && "bg-fg/[0.025]", d === today && "bg-brand-soft/60 font-bold")}>
                  <div className="text-fg-subtle uppercase">{["L", "M", "M", "G", "V", "S", "D"][weekdayMon0(d)]}</div>
                  <div className="text-sm font-semibold tabular-nums">{+d.slice(8)}</div>
                </div>
              ))}
            </div>
            {apartments.map((a) => {
              const rows = bookings.filter((b) => b.apartmentId === a.id);
              return (
                <div key={a.id} className="relative grid border-b border-line last:border-0" style={{ gridTemplateColumns: `11rem repeat(${DAYS}, ${col})` }}>
                  <div className="sticky left-0 z-10 flex items-center bg-bg px-4 py-4 text-sm font-semibold">
                    <span className="truncate">{a.name}</span>
                  </div>
                  {days.map((d) => (
                    <Link
                      key={d}
                      href={`/admin/prenotazioni/nuova?residenza=${a.id}&arrivo=${d}`}
                      aria-label={`Nuova prenotazione ${a.name} dal ${d}`}
                      className={cn("h-14 border-l border-line transition-colors hover:bg-brand-soft/40", weekdayMon0(d) >= 5 && "bg-fg/[0.025]", d === today && "bg-brand-soft/30")}
                    />
                  ))}
                  {rows.map((b) => {
                    const from = Math.max(0, diffDays(start, b.checkIn));
                    const to = Math.min(DAYS, diffDays(start, b.checkOut));
                    if (to <= 0 || from >= DAYS) return null;
                    // le barre partono a metà del giorno di arrivo e finiscono a metà di quello di partenza
                    const left = `calc(11rem + (100% - 11rem) * ${(from + (diffDays(start, b.checkIn) >= 0 ? 0.5 : 0)) / DAYS})`;
                    const right = `calc((100% - 11rem) * ${(DAYS - to - (diffDays(start, b.checkOut) <= DAYS ? 0.5 : 0)) / DAYS})`;
                    return (
                      <Link
                        key={b.id}
                        href={`/admin/prenotazioni?id=${b.id}`}
                        title={`${b.guestName} · ${b.checkIn} → ${b.checkOut}`}
                        className={cn("absolute top-2.5 bottom-2.5 z-[5] flex items-center overflow-hidden rounded-lg px-2 text-xs font-semibold whitespace-nowrap shadow-soft transition-transform hover:scale-y-110", TONE[b.status as keyof typeof TONE] ?? TONE.confirmed)}
                        style={{ left, right }}
                      >
                        <span className="truncate">{b.status === "blocked" ? `Blocco · ${b.guestName}` : b.guestName}</span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <div className="mt-4 flex flex-wrap gap-5 text-xs text-fg-muted">
        <span className="inline-flex items-center gap-2"><span className={cn("h-3 w-6 rounded", TONE.confirmed)} /> Confermata</span>
        <span className="inline-flex items-center gap-2"><span className={cn("h-3 w-6 rounded", TONE.pending)} /> In attesa di pagamento</span>
        <span className="inline-flex items-center gap-2"><span className={cn("h-3 w-6 rounded", TONE.blocked)} /> Blocco / canale esterno</span>
      </div>
    </>
  );
}
