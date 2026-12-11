"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { relativeTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

/**
 * Notification Center: polling ogni 15 s (nessun servizio esterno richiesto),
 * badge con i non letti e toast in tempo reale per le nuove notifiche.
 */
export function NotificationBell() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState<Item[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const j = (await res.json()) as { unread: number; items: Item[] };
      setItems(j.items);
      setUnread(j.unread);
      if (seen.current) {
        const fresh = j.items.filter((i) => !seen.current!.has(i.id) && !i.readAt);
        if (fresh.length) {
          setToasts((t) => [...fresh.slice(0, 3), ...t].slice(0, 4));
          router.refresh();
        }
      }
      seen.current = new Set(j.items.map((i) => i.id));
    } catch {
      /* rete assente: si riprova al prossimo giro */
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento
    void poll();
    const id = window.setInterval(() => document.visibilityState === "visible" && poll(), 15_000);
    return () => window.clearInterval(id);
  }, [poll]);

  useEffect(() => {
    if (!toasts.length) return;
    const id = window.setTimeout(() => setToasts((t) => t.slice(0, -1)), 7000);
    return () => window.clearTimeout(id);
  }, [toasts]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={`Notifiche${unread ? `: ${unread} non lette` : ""}`}
          aria-expanded={open}
          className="relative grid size-10 place-items-center rounded-full border border-line bg-bg transition-colors hover:bg-fg/5"
        >
          <Bell className="size-4" strokeWidth={1.75} />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[0.65rem] font-bold text-white tabular-nums">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-2xl border border-line bg-bg shadow-lift"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="text-sm font-semibold">Notifiche</p>
                <Link href="/admin/notifiche" onClick={() => setOpen(false)} className="text-xs font-semibold text-brand-fg">
                  Vedi tutte
                </Link>
              </div>
              <ul className="max-h-96 overflow-y-auto" data-lenis-prevent>
                {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-fg-subtle">Nessuna notifica</li>}
                {items.map((n) => (
                  <li key={n.id}>
                    <Link href={n.href ?? "/admin/notifiche"} onClick={() => setOpen(false)} className="flex gap-3 border-b border-line px-4 py-3 transition-colors last:border-0 hover:bg-fg/[0.03]">
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : n.type === "security.alert" ? "bg-danger" : "bg-brand")} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{n.title}</span>
                        <span className="block truncate text-xs text-fg-muted">{n.body}</span>
                        <span className="mt-0.5 block text-[0.68rem] text-fg-subtle">{relativeTime(n.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-bg p-4 shadow-lift"
            >
              <span className={cn("mt-1 size-2 shrink-0 rounded-full", t.type === "security.alert" ? "bg-danger" : "bg-brand")} />
              <Link href={t.href ?? "/admin/notifiche"} className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="truncate text-xs text-fg-muted">{t.body}</p>
              </Link>
              <button type="button" aria-label="Chiudi" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-fg-subtle hover:text-fg">
                <X className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
