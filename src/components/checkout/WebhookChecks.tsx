"use client";

import { motion } from "framer-motion";
import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckItem {
  name: string;
  ok: boolean | null;
  detail: string;
}

/** Elenco animato dei controlli di sicurezza eseguiti sul webhook. */
export function WebhookChecks({ checks, compact }: { checks: CheckItem[]; compact?: boolean }) {
  return (
    <ol className={cn("space-y-2", compact && "space-y-1.5")}>
      {checks.map((c, i) => (
        <motion.li
          key={`${c.name}-${i}`}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.18, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-start gap-3 rounded-xl border border-line bg-bg px-3.5 py-2.5"
        >
          <span
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
              c.ok === true && "bg-success/15 text-success",
              c.ok === false && "bg-danger/15 text-danger",
              c.ok === null && "bg-fg/10 text-fg-subtle"
            )}
          >
            {c.ok === true ? <Check className="size-3" strokeWidth={3} /> : c.ok === false ? <X className="size-3" strokeWidth={3} /> : <Minus className="size-3" strokeWidth={3} />}
          </span>
          <span className="min-w-0 text-sm">
            <span className="font-semibold">{c.name}</span>
            <span className="block truncate text-xs text-fg-subtle">{c.detail}</span>
          </span>
        </motion.li>
      ))}
    </ol>
  );
}
