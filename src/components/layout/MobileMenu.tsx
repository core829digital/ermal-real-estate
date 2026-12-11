"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ButtonLink } from "@/components/ui/Button";
import { site } from "@/lib/site";

const ease = [0.76, 0, 0.24, 1] as const;

export function MobileMenu({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      initial={{ clipPath: "inset(0 0 100% 0)" }}
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.8, ease }}
      className="fixed inset-0 z-40 flex flex-col bg-bg px-6 pt-28 pb-8 lg:hidden"
    >
      <nav aria-label="Menu mobile" className="flex flex-1 flex-col justify-center">
        <ul className="space-y-1">
          {[{ href: "/", label: "Home" }, ...site.nav].map((item, i) => (
            <li key={item.href} className="overflow-hidden">
              <motion.div initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }} transition={{ duration: 0.8, delay: 0.15 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}>
                <Link href={item.href} onClick={onClose} className="group flex items-baseline gap-4 py-1.5">
                  <span className="text-xs font-semibold tabular-nums text-fg-subtle">0{i + 1}</span>
                  <span className="display text-[2.9rem] transition-colors group-hover:text-brand-fg">{item.label}</span>
                </Link>
              </motion.div>
            </li>
          ))}
        </ul>
      </nav>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.5 } }} exit={{ opacity: 0 }} className="space-y-5">
        <ButtonLink href="/appartamenti" variant="brand" size="lg" className="w-full" onClick={onClose} arrow>
          Verifica disponibilità
        </ButtonLink>
        <div className="flex items-center justify-between text-sm text-fg-muted">
          <a href={`mailto:${site.contacts.email}`}>{site.contacts.email}</a>
          <ThemeToggle />
        </div>
      </motion.div>
    </motion.div>
  );
}
