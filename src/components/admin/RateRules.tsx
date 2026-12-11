"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { createRateRuleAction, rateRuleAction } from "@/app/admin/actions";
import { Field, Input, inputClass } from "@/components/forms/fields";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Apt = { id: string; name: string; baseCents: number; highCents: number };

const EMPTY = { name: "", apartmentId: "", start: "", end: "", kind: "percent" as "percent" | "fixed", value: "" };

/** Anteprima dell'effetto su una notte: stessa formula del preventivo server (arrotondata all'euro). */
function preview(baseCents: number, kind: "percent" | "fixed", raw: string): number | null {
  const v = Number(raw);
  if (!raw || !Number.isFinite(v)) return null;
  if (kind === "fixed") return v > 0 ? Math.round(v * 100) : null;
  return Math.max(100, Math.round((baseCents * (100 + v)) / 100 / 100) * 100);
}

export function RateRuleForm({ apartments }: { apartments: Apt[] }) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  const shown = v.apartmentId ? apartments.filter((a) => a.id === v.apartmentId) : apartments;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const r = await createRateRuleAction({ ...v, apartmentId: v.apartmentId || null, active: true });
      if (r.ok) {
        setV(EMPTY);
        setErrors({});
        setMsg({ ok: true, t: r.message ?? "Creata" });
      } else {
        setErrors(r.fields ?? {});
        setMsg({ ok: false, t: r.error });
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome (visibile nel preventivo)" htmlFor="r-name" error={errors.name} className="sm:col-span-2">
          <Input id="r-name" value={v.name} onChange={set("name")} maxLength={60} placeholder="Es. Ponte dell'Immacolata" />
        </Field>
        <Field label="Residenza" htmlFor="r-apt" error={errors.apartmentId} className="sm:col-span-2">
          <select id="r-apt" className={inputClass} value={v.apartmentId} onChange={set("apartmentId")}>
            <option value="">Tutte le residenze</option>
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Prima notte" htmlFor="r-start" error={errors.start}>
          <Input id="r-start" type="date" value={v.start} onChange={set("start")} />
        </Field>
        <Field label="Ultima notte (inclusa)" htmlFor="r-end" error={errors.end}>
          <Input id="r-end" type="date" value={v.end} min={v.start || undefined} onChange={set("end")} />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-medium">Tipo di tariffa</p>
          <div role="radiogroup" aria-label="Tipo di tariffa" className="inline-flex rounded-full border border-line p-1">
            {(
              [
                ["percent", "Variazione %"],
                ["fixed", "Prezzo fisso a notte"],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={v.kind === k} onClick={() => setV({ ...v, kind: k, value: "" })} className={cn("rounded-full px-4 py-2 text-sm font-semibold transition-colors", v.kind === k ? "bg-fg text-bg" : "text-fg-muted")}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <Field
          label={v.kind === "percent" ? "Variazione (es. −15 o 20)" : "Prezzo a notte (€)"}
          htmlFor="r-value"
          error={errors.value}
          hint={v.kind === "percent" ? "Negativo per gli sconti. Il risultato è arrotondato all'euro." : "Sostituisce il prezzo stagionale per le notti del periodo."}
          className="sm:col-span-2"
        >
          <Input id="r-value" type="number" inputMode="decimal" step={v.kind === "percent" ? 1 : 5} value={v.value} onChange={set("value")} />
        </Field>
      </div>

      {v.value && (
        <div className="rounded-2xl bg-brand-mist p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">Anteprima a notte</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {shown.slice(0, 6).map((a) => {
              const lo = preview(a.baseCents, v.kind, v.value);
              const hi = preview(a.highCents, v.kind, v.value);
              return (
                <li key={a.id} className="flex justify-between gap-3">
                  <span className="truncate text-fg-muted">{a.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {v.kind === "fixed" ? (
                      <b>{lo ? formatEuro(lo) : "—"}</b>
                    ) : (
                      <>
                        {formatEuro(a.baseCents)} → <b>{lo ? formatEuro(lo) : "—"}</b>
                        <span className="text-fg-subtle"> · alta {formatEuro(a.highCents)} → {hi ? formatEuro(hi) : "—"}</span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="h-11 rounded-full bg-fg px-5 text-sm font-semibold text-bg disabled:opacity-50">
          {pending ? "Salvo…" : "Crea tariffa"}
        </button>
        {msg && (
          <p role="status" className={cn("text-sm font-medium", msg.ok ? "text-success" : "text-danger")}>
            {msg.t}
          </p>
        )}
      </div>
    </form>
  );
}

export function RateRuleActions({ id, active, name }: { id: string; active: boolean; name: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`${active ? "Disattiva" : "Attiva"} ${name}`}
        disabled={pending}
        onClick={() => start(async () => void (await rateRuleAction(id, active ? "deactivate" : "activate")))}
        className={cn("relative h-6 w-11 rounded-full transition-colors disabled:opacity-50", active ? "bg-success" : "bg-fg/15")}
      >
        <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-bg shadow transition-transform", active && "translate-x-5")} />
      </button>
      <button
        type="button"
        aria-label={`Elimina ${name}`}
        disabled={pending}
        onClick={() => confirm(`Eliminare la tariffa «${name}»? I preventivi già pagati non cambiano.`) && start(async () => void (await rateRuleAction(id, "delete")))}
        className="grid size-9 place-items-center rounded-full text-fg-subtle transition-colors hover:bg-danger/5 hover:text-danger disabled:opacity-50"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
