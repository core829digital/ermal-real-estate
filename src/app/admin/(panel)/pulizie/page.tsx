import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, BedDouble } from "lucide-react";
import { HousekeepingControls } from "@/components/admin/HousekeepingControls";
import { HK_LABEL, HK_ORDER, HK_TONE } from "@/components/admin/housekeeping";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { housekeepingBoard, type HousekeepingCard } from "@/lib/data/operations";
import { formatDateShort, formatDateWeekday, relativeTime, todayInRome } from "@/lib/dates";
import { cn, plural } from "@/lib/utils";

/** Priorità: cambio in giornata non pronto → da pulire con arrivo oggi → da pulire → in corso → resto. */
function priority(c: HousekeepingCard): number {
  const ready = c.status === "inspected" || c.status === "clean";
  if (c.sameDayTurnover && !ready) return 0;
  if (c.arrivalToday && !ready) return 1;
  if (c.status === "dirty") return 2;
  if (c.status === "in_progress") return 3;
  return 4;
}

export default async function HousekeepingPage() {
  await requireAdmin();
  const today = todayInRome();
  const board = (await housekeepingBoard()).sort((a, b) => priority(a) - priority(b));
  const counts = HK_ORDER.map((s) => ({ s, n: board.filter((c) => c.status === s).length }));

  return (
    <>
      <PageHeader
        title="Pulizie"
        description={`Situazione di ${formatDateWeekday(today)}. Il check-out segna la residenza “da pulire”; chi pulisce aggiorna lo stato dal telefono. “Pronta” significa controllata e consegnabile.`}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {counts.map(({ s, n }) => (
          <span key={s} className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold", HK_TONE[s])}>
            {HK_LABEL[s]} <span className="tabular-nums">{n}</span>
          </span>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {board.map((c) => {
          const ready = c.status === "inspected" || c.status === "clean";
          const urgent = (c.sameDayTurnover || c.arrivalToday) && !ready;
          return (
            <Card key={c.apartmentId} className={cn("flex flex-col gap-4", urgent && "border-danger/40")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="display text-2xl">{c.apartmentName}</h2>
                  <p className="mt-0.5 text-xs text-fg-subtle">
                    {c.updatedAt ? (
                      <>
                        Aggiornata {relativeTime(c.updatedAt)}
                        {c.updatedBy && <> · {c.updatedBy}</>}
                      </>
                    ) : (
                      "Nessun aggiornamento registrato"
                    )}
                  </p>
                </div>
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold", HK_TONE[c.status])}>{HK_LABEL[c.status]}</span>
              </div>

              {urgent && (
                <p className="flex items-start gap-2 rounded-2xl bg-danger/8 p-3 text-sm font-medium text-danger">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  {c.sameDayTurnover ? "Cambio in giornata: da preparare prima del check-in di oggi." : "Arrivo oggi: la residenza non è ancora pronta."}
                </p>
              )}

              <ul className="space-y-1.5 text-sm">
                {c.departureToday && (
                  <li className="flex items-center gap-2">
                    <ArrowUpRight className="size-4 text-fg-subtle" /> Parte oggi:{" "}
                    <Link href={`/admin/prenotazioni/${c.departureToday.id}`} className="font-medium hover:underline">
                      {c.departureToday.guestName}
                    </Link>
                    {c.departureToday.checkedOutAt && <span className="text-xs text-success">· uscito</span>}
                  </li>
                )}
                {c.occupant && (
                  <li className="flex items-center gap-2">
                    <BedDouble className="size-4 text-fg-subtle" /> Occupata da{" "}
                    <Link href={`/admin/prenotazioni/${c.occupant.id}`} className="font-medium hover:underline">
                      {c.occupant.guestName}
                    </Link>
                    <span className="text-xs text-fg-subtle">fino al {formatDateShort(c.occupant.checkOut)}</span>
                  </li>
                )}
                {c.nextArrival ? (
                  <li className="flex items-center gap-2">
                    <ArrowDownRight className="size-4 text-fg-subtle" /> {c.nextArrival.checkIn === today ? "Arriva oggi:" : `Prossimo arrivo ${formatDateShort(c.nextArrival.checkIn)}:`}{" "}
                    <Link href={`/admin/prenotazioni/${c.nextArrival.id}`} className="font-medium hover:underline">
                      {c.nextArrival.guestName}
                    </Link>
                    <span className="text-xs text-fg-subtle">· {plural(c.nextArrival.guests, "ospite", "ospiti")}</span>
                  </li>
                ) : (
                  <li className="text-fg-subtle">Nessun arrivo nei prossimi 60 giorni.</li>
                )}
                {c.note && <li className="text-xs text-fg-muted">Nota: {c.note}</li>}
              </ul>

              <div className="mt-auto">
                <HousekeepingControls apartmentId={c.apartmentId} status={c.status} />
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
