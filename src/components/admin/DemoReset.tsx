"use client";

import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { resetDemo } from "@/app/admin/actions";

export function DemoReset() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mt-5 border-t border-line pt-4">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm("Ripristinare tutti i dati demo? Le modifiche fatte andranno perse.")) return;
          start(async () => {
            const r = await resetDemo();
            setMsg(r.ok ? (r.message ?? "Fatto") : r.error);
          });
        }}
        className="inline-flex items-center gap-2 text-sm font-semibold text-brand-fg disabled:opacity-50"
      >
        <RotateCcw className={`size-4 ${pending ? "animate-spin" : ""}`} /> Ripristina dati demo
      </button>
      {msg && <p className="mt-2 text-xs text-fg-muted">{msg}</p>}
    </div>
  );
}
