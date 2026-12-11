"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CalendarDays, Search, Users } from "lucide-react";
import { track } from "@/components/analytics/consent";
import { addDays, todayInRome } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Barra di ricerca disponibilità (date + ospiti) → elenco residenze filtrato. */
export function QuickSearch({ className, initial }: { className?: string; initial?: { checkIn?: string; checkOut?: string; guests?: number } }) {
  const router = useRouter();
  const today = useMemo(() => todayInRome(), []);
  const [checkIn, setCheckIn] = useState(initial?.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(initial?.checkOut ?? "");
  const [guests, setGuests] = useState(String(initial?.guests ?? 2));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (checkIn && checkOut && checkOut > checkIn) {
      q.set("arrivo", checkIn);
      q.set("partenza", checkOut);
    }
    q.set("ospiti", guests);
    track("search_availability", { guests: Number(guests), dates: Boolean(checkIn && checkOut) });
    router.push(`/appartamenti?${q.toString()}#risultati`);
  };

  const field = "flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-fg/[0.04] focus-within:bg-fg/[0.05]";
  const input = "w-full min-w-0 bg-transparent text-[0.95rem] font-medium text-fg outline-none [color-scheme:inherit]";

  return (
    <form
      onSubmit={submit}
      className={cn(
        "mx-auto flex w-full max-w-4xl flex-col gap-1 rounded-[1.75rem] border border-line/80 bg-bg-elev/85 p-2 shadow-lift backdrop-blur-xl md:flex-row md:items-center",
        className
      )}
      aria-label="Verifica disponibilità"
    >
      <label className={field}>
        <CalendarDays className="size-[1.1rem] shrink-0 text-brand-fg" strokeWidth={1.75} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.66rem] font-semibold tracking-[0.18em] text-fg-subtle uppercase">Arrivo</span>
          <input
            type="date"
            className={input}
            min={today}
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              if (!checkOut || checkOut <= e.target.value) setCheckOut(addDays(e.target.value, 3));
            }}
          />
        </span>
      </label>
      <span className="hidden h-10 w-px bg-line md:block" />
      <label className={field}>
        <CalendarDays className="size-[1.1rem] shrink-0 text-brand-fg" strokeWidth={1.75} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.66rem] font-semibold tracking-[0.18em] text-fg-subtle uppercase">Partenza</span>
          <input type="date" className={input} min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </span>
      </label>
      <span className="hidden h-10 w-px bg-line md:block" />
      <label className={cn(field, "md:max-w-[11rem]")}>
        <Users className="size-[1.1rem] shrink-0 text-brand-fg" strokeWidth={1.75} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.66rem] font-semibold tracking-[0.18em] text-fg-subtle uppercase">Ospiti</span>
          <select className={cn(input, "appearance-none")} value={guests} onChange={(e) => setGuests(e.target.value)}>
            {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n} className="bg-bg text-fg">
                {n} {n === 1 ? "ospite" : "ospiti"}
              </option>
            ))}
          </select>
        </span>
      </label>
      <button
        type="submit"
        className="group flex h-14 items-center justify-center gap-2 rounded-[1.25rem] bg-fg px-7 text-sm font-semibold text-bg transition-[box-shadow,transform] duration-500 hover:shadow-lift active:scale-[0.98] md:h-[3.6rem]"
      >
        <Search className="size-4 transition-transform duration-500 group-hover:rotate-[-12deg] group-hover:scale-110" strokeWidth={2} />
        Cerca disponibilità
      </button>
    </form>
  );
}
