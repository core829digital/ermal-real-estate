"use client";

import { useEffect, useState, useTransition } from "react";
import { bookingAction } from "@/app/admin/actions";
import type { BookingStatus, PaymentStatus } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export function BookingActions({ id, status, paymentStatus, seen }: { id: string; status: BookingStatus; paymentStatus: PaymentStatus; seen: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    if (!seen) void bookingAction(id, "seen");
  }, [id, seen]);

  const run = (a: Parameters<typeof bookingAction>[1], confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    start(async () => {
      const r = await bookingAction(id, a);
      setMsg(r.ok ? { ok: true, t: r.message ?? "Fatto" } : { ok: false, t: r.error });
    });
  };

  const btn = "h-10 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-50";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(status === "pending" || status === "expired") && (
          <button type="button" disabled={pending} onClick={() => run("confirm", "Confermare manualmente la prenotazione?")} className={cn(btn, "bg-fg text-bg")}>
            Conferma
          </button>
        )}
        {status !== "cancelled" && status !== "expired" && paymentStatus !== "paid" && status !== "blocked" && (
          <button type="button" disabled={pending} onClick={() => run("mark_paid")} className={cn(btn, "border border-line hover:bg-fg/5")}>
            Segna come pagata
          </button>
        )}
        {paymentStatus === "paid" && status === "confirmed" && (
          <button type="button" disabled={pending} onClick={() => run("refund_cancel", "Annullare e rimborsare l’ospite?")} className={cn(btn, "border border-danger/40 text-danger hover:bg-danger/5")}>
            Annulla e rimborsa
          </button>
        )}
        {status !== "cancelled" && status !== "expired" && (
          <button type="button" disabled={pending} onClick={() => run("cancel", status === "blocked" ? "Rimuovere il blocco date?" : "Annullare la prenotazione senza rimborso?")} className={cn(btn, "text-danger hover:bg-danger/5")}>
            {status === "blocked" ? "Rimuovi blocco" : "Annulla"}
          </button>
        )}
      </div>
      {msg && <p className={cn("mt-3 text-sm font-medium", msg.ok ? "text-success" : "text-danger")}>{msg.t}</p>}
    </div>
  );
}
