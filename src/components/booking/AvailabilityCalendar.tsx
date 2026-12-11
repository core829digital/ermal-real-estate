"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, addMonths, daysInMonth, diffDays, eachNight, formatMonth, monthStart, weekdayMon0 } from "@/lib/dates";
import { cn } from "@/lib/utils";

export interface Availability {
  busyNights: Set<string>;
  prices: Record<string, number>;
  minNights: number;
  today: string;
}

const WEEKDAYS = ["Lu", "Ma", "Me", "Gi", "Ve", "Sa", "Do"];

/**
 * Calendario disponibilità a intervallo (arrivo → partenza).
 * - notti occupate barrate, non selezionabili come arrivo;
 * - la partenza è valida solo se tutte le notti intermedie sono libere
 *   (un giorno di arrivo altrui può essere il proprio giorno di partenza);
 * - prezzo per notte sotto ogni giorno; soggiorno minimo applicato.
 */
export function AvailabilityCalendar({
  slug,
  checkIn,
  checkOut,
  onChange,
  months = 2,
}: {
  slug: string;
  checkIn: string | null;
  checkOut: string | null;
  onChange: (ci: string | null, co: string | null) => void;
  months?: 1 | 2;
}) {
  const [cursor, setCursor] = useState<string | null>(null);
  const [data, setData] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const [dir, setDir] = useState(1);

  const load = useCallback(
    // il flag di caricamento lo imposta chi chiama da un evento (lo stato iniziale è già "in caricamento")
    async (from: string) => {
      try {
        const res = await fetch(`/api/availability?apartment=${encodeURIComponent(slug)}&from=${from}&to=${addMonths(from, months + 1)}`, { cache: "no-store" });
        const j = (await res.json()) as { busy: { checkIn: string; checkOut: string }[]; prices: Record<string, number>; minNights: number; today: string };
        const busyNights = new Set<string>();
        j.busy.forEach((b) => eachNight(b.checkIn, b.checkOut).forEach((n) => busyNights.add(n)));
        setData((prev) => ({
          busyNights: new Set([...(prev?.busyNights ?? []), ...busyNights]),
          prices: { ...(prev?.prices ?? {}), ...j.prices },
          minNights: j.minNights,
          today: j.today,
        }));
        setCursor((c) => c ?? monthStart(checkIn ?? j.today));
      } finally {
        setLoading(false);
      }
    },
    [slug, months, checkIn]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps -- carica una volta, poi per mese
  useEffect(() => void load(monthStart(checkIn ?? new Date().toISOString().slice(0, 10))), [slug]);

  const today = data?.today ?? null;
  const isBusy = (d: string) => data?.busyNights.has(d) ?? false;

  const rangeFree = useCallback(
    (ci: string, co: string) => eachNight(ci, co).every((n) => !(data?.busyNights.has(n) ?? false)),
    [data]
  );

  const pick = (d: string) => {
    if (!data || !today || d < today) return;
    if (!checkIn || checkOut || d <= checkIn) {
      if (isBusy(d)) return;
      onChange(d, null);
      return;
    }
    if (diffDays(checkIn, d) < data.minNights || !rangeFree(checkIn, d)) return;
    onChange(checkIn, d);
  };

  const go = (n: number) => {
    if (!cursor) return;
    const next = addMonths(cursor, n);
    if (today && next < monthStart(today)) return;
    setDir(n);
    setCursor(next);
    if (!data?.prices[addDays(addMonths(next, months), -1)]) {
      setLoading(true);
      void load(next);
    }
  };

  const monthsList = useMemo(() => (cursor ? Array.from({ length: months }, (_, i) => addMonths(cursor, i)) : []), [cursor, months]);
  const selectingEnd = Boolean(checkIn && !checkOut);

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => go(-1)} disabled={!cursor || !today || cursor <= monthStart(today)} aria-label="Mese precedente" className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg/5 disabled:opacity-30">
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-xs font-medium text-fg-subtle" aria-live="polite">
          {loading ? "Aggiornamento disponibilità…" : selectingEnd ? `Scegli la partenza · minimo ${data?.minNights} notti` : "Scegli la data di arrivo"}
        </p>
        <button type="button" onClick={() => go(1)} disabled={!cursor} aria-label="Mese successivo" className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg/5 disabled:opacity-30">
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={cursor ?? "empty"}
            custom={dir}
            initial={{ x: dir * 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -dir * 40, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className={cn("grid gap-6", months === 2 && "sm:grid-cols-2")}
          >
            {monthsList.map((m, mi) => (
              <div key={m} className={cn(mi === 1 && "hidden sm:block")}>
                <p className="mb-3 text-center text-sm font-semibold">{formatMonth(m)}</p>
                <div className="grid grid-cols-7 text-center text-[0.65rem] font-semibold tracking-wider text-fg-subtle uppercase">
                  {WEEKDAYS.map((w) => (
                    <span key={w} className="py-1">
                      {w}
                    </span>
                  ))}
                </div>
                <div role="grid" aria-label={formatMonth(m)} className="grid grid-cols-7 gap-y-1">
                  {Array.from({ length: weekdayMon0(m) }, (_, i) => (
                    <span key={`e${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth(m) }, (_, i) => {
                    const d = addDays(m, i);
                    const past = !today || d < today;
                    const busy = isBusy(d);
                    const inRange = checkIn && (checkOut ? d > checkIn && d < checkOut : hover && selectingEnd && d > checkIn && d < hover && rangeFree(checkIn, hover));
                    const isStart = d === checkIn;
                    const isEnd = d === checkOut || (selectingEnd && d === hover && hover > checkIn! && rangeFree(checkIn!, hover) && diffDays(checkIn!, hover) >= (data?.minNights ?? 1));
                    const validEnd = selectingEnd && d > checkIn! && diffDays(checkIn!, d) >= (data?.minNights ?? 1) && rangeFree(checkIn!, d);
                    const disabled = past || (selectingEnd && d > checkIn! ? !validEnd : busy);
                    const price = data?.prices[d];
                    return (
                      <button
                        key={d}
                        type="button"
                        role="gridcell"
                        aria-selected={isStart || d === checkOut || undefined}
                        aria-disabled={disabled || undefined}
                        aria-label={`${d}${busy ? " occupato" : ""}`}
                        onClick={() => !disabled && pick(d)}
                        onMouseEnter={() => setHover(d)}
                        onMouseLeave={() => setHover(null)}
                        className={cn(
                          "relative flex h-12 flex-col items-center justify-center text-sm transition-colors",
                          inRange && "bg-brand-soft/70",
                          isStart && (checkOut || (hover && validEnd)) && "rounded-l-xl",
                          isEnd && "rounded-r-xl",
                          disabled ? "cursor-not-allowed" : "cursor-pointer"
                        )}
                      >
                        <span
                          className={cn(
                            "relative z-10 grid size-10 place-items-center rounded-xl leading-none transition-colors",
                            (isStart || isEnd) && "bg-fg font-semibold text-bg",
                            !isStart && !isEnd && !disabled && "hover:bg-fg/8",
                            past && "text-fg-subtle/40",
                            busy && !past && "text-fg-subtle/50 line-through decoration-fg-subtle/60"
                          )}
                        >
                          <span>{+d.slice(8)}</span>
                          {!past && !busy && price ? (
                            <span className={cn("mt-0.5 text-[0.56rem] font-medium tabular-nums", isStart || isEnd ? "text-bg/75" : "text-fg-subtle")}>{Math.round(price / 100)}</span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.72rem] text-fg-subtle">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded bg-fg" /> Selezione
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="text-fg-subtle/60 line-through">12</span> Occupato
        </span>
        <span>Prezzi in € per notte</span>
      </div>
    </div>
  );
}
