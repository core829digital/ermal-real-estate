"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { markMessageHandled } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

export function HandledToggle({ id, handled }: { id: string; handled: boolean }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useOptimistic(handled);
  return (
    <button
      type="button"
      aria-pressed={value}
      disabled={pending}
      onClick={() => start(async () => { setValue(!value); await markMessageHandled(id, !value); })}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        value ? "border-success/30 bg-success/10 text-success" : "border-line text-fg-muted hover:bg-fg/5"
      )}
    >
      <Check className="size-3.5" strokeWidth={3} /> {value ? "Gestito" : "Segna come gestito"}
    </button>
  );
}
