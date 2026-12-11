"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Firma del padrone di casa: nome in corsivo e un tratto di penna che si disegna. */
export function Signature({ name, role, className }: { name: string; role: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("inline-flex flex-col", className)}>
      <span className="font-display text-4xl font-light italic">{name}</span>
      <svg viewBox="0 0 260 24" className="-mt-1 h-5 w-56 text-accent" aria-hidden>
        <motion.path
          d="M3 15C40 7 78 5 118 10S196 21 257 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 1.6, delay: 0.2, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>
      <span className="mt-2 text-xs font-semibold tracking-[0.2em] text-fg-subtle uppercase">{role}</span>
    </div>
  );
}
