"use client";

import { useOptimistic, useTransition } from "react";
import { housekeepingAction } from "@/app/admin/actions";
import type { HousekeepingStatus } from "@/lib/data/operations";
import { cn } from "@/lib/utils";
import { HK_LABEL, HK_ORDER as ORDER, HK_TONE } from "./housekeeping";

/** Selettore a segmenti: un tocco per passare allo stato successivo, utilizzabile da telefono. */
export function HousekeepingControls({ apartmentId, status }: { apartmentId: string; status: HousekeepingStatus }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useOptimistic(status);
  return (
    <div role="radiogroup" aria-label="Stato pulizie" className="grid grid-cols-4 gap-1 rounded-2xl bg-fg/5 p-1">
      {ORDER.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          disabled={pending}
          onClick={() =>
            value !== s &&
            start(async () => {
              setValue(s);
              await housekeepingAction(apartmentId, s);
            })
          }
          className={cn(
            "min-h-10 rounded-xl px-1.5 text-[0.72rem] leading-tight font-semibold transition-colors",
            value === s ? cn(HK_TONE[s], "shadow-sm ring-1 ring-current/20") : "text-fg-muted hover:bg-bg hover:text-fg"
          )}
        >
          {HK_LABEL[s]}
        </button>
      ))}
    </div>
  );
}
