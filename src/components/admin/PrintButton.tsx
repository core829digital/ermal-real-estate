"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Stampa" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5 print:hidden">
      <Printer className="size-4" /> {label}
    </button>
  );
}
