import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PrintButton } from "@/components/admin/PrintButton";
import { StayControls } from "@/components/admin/StayControls";
import { Card, PageHeader, PaymentBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { movements } from "@/lib/data/operations";
import type { Booking } from "@/lib/data/types";
import { addDays, formatDateLong, formatDateShort, formatDateWeekday, isIsoDate, todayInRome } from "@/lib/dates";
import { cn, plural } from "@/lib/utils";

const DAYS = 14;

function Row({ b, today, day, kind }: { b: Booking; today: string; day: string; kind: "in" | "out" }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-3 py-3 print:break-inside-avoid">
      <div className="min-w-0">
        <Link href={`/admin/prenotazioni/${b.id}`} className="block truncate text-sm font-semibold hover:underline">
          {b.guestName} <span className="font-normal text-fg-subtle">· {b.reference}</span>
        </Link>
        <p className="truncate text-xs text-fg-muted">
          {b.apartmentName} · {plural(b.guests, "ospite", "ospiti")} · {plural(b.nights, "notte", "notti")} ({formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)})
          {b.guestPhone && <> · {b.guestPhone}</>}
        </p>
        {(b.notes || b.internalNotes) && (
          <p className="mt-1 line-clamp-2 text-xs text-fg">
            {b.internalNotes && <span className="font-semibold">Staff: </span>}
            {b.internalNotes ?? b.notes}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {kind === "in" && b.paymentStatus !== "paid" && <PaymentBadge status={b.paymentStatus} />}
        {day <= today && (
          <div className="print:hidden">
            <StayControls id={b.id} checkedInAt={b.checkedInAt} checkedOutAt={b.checkedOutAt} canCheckIn={b.checkIn <= today} size="sm" />
          </div>
        )}
        <span className="hidden text-xs print:inline">☐</span>
      </div>
    </li>
  );
}

export default async function MovementsPage({ searchParams }: PageProps<"/admin/movimenti">) {
  await requireAdmin();
  const today = todayInRome();
  const raw = (await searchParams).da;
  const from = typeof raw === "string" && isIsoDate(raw) ? raw : today;
  const days = await movements(from, DAYS);
  const busy = days.filter((d) => d.arrivals.length || d.departures.length);
  const arrivals = days.reduce((s, d) => s + d.arrivals.length, 0);
  const departures = days.reduce((s, d) => s + d.departures.length, 0);

  const nav = "grid size-10 place-items-center rounded-full border border-line bg-bg hover:bg-fg/5 print:hidden";
  return (
    <>
      <PageHeader
        title="Arrivi e partenze"
        description={`Dal ${formatDateLong(from)} al ${formatDateLong(addDays(from, DAYS - 1))}: ${plural(arrivals, "arrivo", "arrivi")} e ${plural(departures, "partenza", "partenze")}. Registra check-in e check-out dalla reception o dal telefono.`}
        actions={
          <>
            <Link href={`/admin/movimenti?da=${addDays(from, -DAYS)}`} className={nav} aria-label="Due settimane prima">
              <ChevronLeft className="size-4" />
            </Link>
            {from !== today && (
              <Link href="/admin/movimenti" className="inline-flex h-10 items-center rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5 print:hidden">
                Oggi
              </Link>
            )}
            <Link href={`/admin/movimenti?da=${addDays(from, DAYS)}`} className={nav} aria-label="Due settimane dopo">
              <ChevronRight className="size-4" />
            </Link>
            <PrintButton label="Stampa il foglio" />
          </>
        }
      />

      {busy.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-fg-subtle">Nessun arrivo o partenza in queste due settimane.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {busy.map((d) => (
            <Card key={d.date} className={cn("print:break-inside-avoid print:rounded-none print:border-x-0 print:border-t-0", d.date === today && "border-fg/25")}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="display text-2xl first-letter:uppercase">
                  {d.date === today ? "Oggi · " : ""}
                  {formatDateWeekday(d.date)}
                </h2>
                <p className="text-xs text-fg-muted tabular-nums">
                  {plural(d.arrivals.length, "arrivo", "arrivi")} · {plural(d.departures.length, "partenza", "partenze")} · {plural(d.stays.length, "residenza occupata", "residenze occupate")} la notte
                </p>
              </div>
              <div className="grid gap-x-8 lg:grid-cols-2">
                <section aria-label="Arrivi">
                  <h3 className="border-b border-line pb-2 text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">Arrivi</h3>
                  {d.arrivals.length ? (
                    <ul className="divide-y divide-line">
                      {d.arrivals.map((b) => (
                        <Row key={b.id} b={b} today={today} day={d.date} kind="in" />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-3 text-sm text-fg-subtle">—</p>
                  )}
                </section>
                <section aria-label="Partenze">
                  <h3 className="border-b border-line pb-2 text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">Partenze</h3>
                  {d.departures.length ? (
                    <ul className="divide-y divide-line">
                      {d.departures.map((b) => (
                        <Row key={b.id} b={b} today={today} day={d.date} kind="out" />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-3 text-sm text-fg-subtle">—</p>
                  )}
                </section>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
