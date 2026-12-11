"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { BellRing, CalendarCheck, CalendarX, CreditCard, Mail, Newspaper, PlugZap, ShieldAlert } from "lucide-react";
import { notificationsAction } from "@/app/admin/actions";
import type { Notification } from "@/lib/data/types";
import { relativeTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

const ICON: Record<string, typeof BellRing> = {
  "booking.created": BellRing,
  "booking.confirmed": CalendarCheck,
  "booking.cancelled": CalendarX,
  "booking.expired": CalendarX,
  "payment.failed": CreditCard,
  "contact.message": Mail,
  "newsletter.subscribed": Newspaper,
  "security.alert": ShieldAlert,
  "integration.booking": PlugZap,
};

export function NotificationsList({ items }: { items: Notification[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-fg-muted">{unread ? `${unread} da leggere` : "Tutte lette"}</p>
        <button
          type="button"
          disabled={!unread || pending}
          onClick={() => start(async () => { await notificationsAction("read_all"); router.refresh(); })}
          className="rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-fg/5 disabled:opacity-40"
        >
          Segna tutte come lette
        </button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line p-10 text-center text-sm text-fg-muted">Nessuna notifica.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-bg">
          {items.map((n) => {
            const Icon = ICON[n.type] ?? BellRing;
            const danger = n.type === "security.alert" || n.type === "payment.failed";
            const body = (
              <div className={cn("flex gap-4 px-5 py-4 transition-colors hover:bg-fg/[0.03]", !n.readAt && "bg-brand-mist/60")}>
                <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full", danger ? "bg-danger/12 text-danger" : "bg-brand/15 text-brand-fg")}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={cn("text-sm", !n.readAt ? "font-semibold" : "font-medium")}>{n.title}</p>
                    <time dateTime={n.createdAt} className="shrink-0 text-xs text-fg-subtle">{relativeTime(n.createdAt)}</time>
                  </div>
                  <p className="mt-0.5 text-sm text-fg-muted">{n.body}</p>
                </div>
                {!n.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" aria-label="Non letta" />}
              </div>
            );
            const markRead = () => { if (!n.readAt) void notificationsAction("read", n.id); };
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={n.href} onClick={markRead} className="block">{body}</Link>
                ) : (
                  <button type="button" onClick={() => start(async () => { await notificationsAction("read", n.id); router.refresh(); })} className="block w-full text-left">{body}</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
