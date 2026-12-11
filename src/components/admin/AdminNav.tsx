"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BedDouble, CalendarRange, LayoutDashboard, Mail, MessagesSquare, ShieldCheck, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/prenotazioni", label: "Prenotazioni", icon: Ticket },
  { href: "/admin/calendario", label: "Calendario", icon: CalendarRange },
  { href: "/admin/appartamenti", label: "Residenze", icon: BedDouble },
  { href: "/admin/notifiche", label: "Notifiche", icon: Bell },
  { href: "/admin/messaggi", label: "Messaggi", icon: MessagesSquare },
  { href: "/admin/email", label: "Email inviate", icon: Mail },
  { href: "/admin/sicurezza", label: "Sicurezza", icon: ShieldCheck },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Backoffice" className="flex gap-1 overflow-x-auto px-3 pb-3 scrollbar-none lg:flex-col lg:px-3 lg:pt-4">
      {ITEMS.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-fg text-bg" : "text-fg-muted hover:bg-fg/5 hover:text-fg"
            )}
          >
            <i.icon className="size-4" strokeWidth={1.75} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
