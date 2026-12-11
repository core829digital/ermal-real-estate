"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Bell, BedDouble, CalendarRange, ChartColumn, Mail, MessagesSquare, ShieldCheck, Sparkles, Sun, Tags, Ticket, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    label: "Operatività",
    items: [
      { href: "/admin", label: "Oggi", icon: Sun },
      { href: "/admin/movimenti", label: "Arrivi e partenze", icon: ArrowLeftRight },
      { href: "/admin/calendario", label: "Calendario", icon: CalendarRange },
      { href: "/admin/pulizie", label: "Pulizie", icon: Sparkles },
    ],
  },
  {
    label: "Vendite",
    items: [
      { href: "/admin/prenotazioni", label: "Prenotazioni", icon: Ticket },
      { href: "/admin/ospiti", label: "Ospiti", icon: Users },
      { href: "/admin/tariffe", label: "Tariffe e offerte", icon: Tags },
      { href: "/admin/report", label: "Report", icon: ChartColumn },
    ],
  },
  {
    label: "Gestione",
    items: [
      { href: "/admin/appartamenti", label: "Residenze", icon: BedDouble },
      { href: "/admin/messaggi", label: "Messaggi", icon: MessagesSquare },
      { href: "/admin/notifiche", label: "Notifiche", icon: Bell },
      { href: "/admin/email", label: "Email inviate", icon: Mail },
      { href: "/admin/sicurezza", label: "Sicurezza", icon: ShieldCheck },
    ],
  },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Backoffice" className="flex gap-1 overflow-x-auto px-3 pb-3 scrollbar-none lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:pt-2 lg:pb-6">
      {GROUPS.map((g, gi) => (
        <div key={g.label} className={cn("flex shrink-0 gap-1 lg:flex-col lg:gap-0.5", gi > 0 && "border-l border-line pl-1 lg:border-l-0 lg:pl-0")}>
          <p className="hidden px-3 pb-1.5 text-[0.62rem] font-semibold tracking-[0.2em] text-fg-subtle uppercase lg:block">{g.label}</p>
          {g.items.map((i) => {
            const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/5 hover:text-fg"
                )}
              >
                <i.icon className="size-4" strokeWidth={1.75} />
                {i.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
