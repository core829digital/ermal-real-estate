"use client";

import { useState, useTransition } from "react";
import { Check, LogIn, LogOut, Undo2 } from "lucide-react";
import { stayAction } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

/**
 * Pulsante unico per il ciclo del soggiorno: check-in → check-out, con annullo.
 * Lo stato di partenza arriva dal server; dopo l'azione la pagina si rivalida.
 */
export function StayControls({
  id,
  checkedInAt,
  checkedOutAt,
  canCheckIn,
  size = "md",
}: {
  id: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  /** Falso prima del giorno di arrivo o se la prenotazione non è confermata. */
  canCheckIn: boolean;
  size?: "sm" | "md";
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (a: Parameters<typeof stayAction>[1], confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setErr(null);
    start(async () => {
      const r = await stayAction(id, a);
      if (!r.ok) setErr(r.error);
    });
  };

  const h = size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm";
  const primary = cn("inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-50", h);
  const undo = "inline-flex size-8 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-fg/5 hover:text-fg disabled:opacity-50";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        {!checkedInAt ? (
          <button type="button" disabled={pending || !canCheckIn} onClick={() => run("check_in")} className={cn(primary, "bg-fg text-bg hover:bg-fg/85")} title={canCheckIn ? undefined : "Disponibile dal giorno di arrivo"}>
            <LogIn className="size-3.5" /> Check-in
          </button>
        ) : !checkedOutAt ? (
          <>
            {size === "md" && (
              <span className={cn(primary, "pointer-events-none border border-success/30 text-success")}>
                <Check className="size-3.5" strokeWidth={3} /> In casa
              </span>
            )}
            <button type="button" disabled={pending} onClick={() => run("check_out")} className={cn(primary, "bg-fg text-bg hover:bg-fg/85")}>
              <LogOut className="size-3.5" /> Check-out
            </button>
            <button type="button" disabled={pending} onClick={() => run("undo_check_in", "Annullare il check-in registrato?")} className={undo} aria-label="Annulla check-in" title="Annulla check-in">
              <Undo2 className="size-3.5" />
            </button>
          </>
        ) : (
          <>
            <span className={cn(primary, "pointer-events-none border border-line text-fg-muted")}>
              <Check className="size-3.5" strokeWidth={3} /> Partito
            </span>
            <button type="button" disabled={pending} onClick={() => run("undo_check_out", "Annullare il check-out registrato?")} className={undo} aria-label="Annulla check-out" title="Annulla check-out">
              <Undo2 className="size-3.5" />
            </button>
          </>
        )}
      </div>
      {err && (
        <p role="alert" className="text-xs font-medium text-danger">
          {err}
        </p>
      )}
    </div>
  );
}
