import "server-only";
import { getDb, iso, isoOrNull } from "@/lib/db/client";
import type { Notification } from "./types";

export type NotificationType =
  | "booking.created"
  | "booking.confirmed"
  | "booking.cancelled"
  | "booking.expired"
  | "payment.failed"
  | "contact.message"
  | "newsletter.subscribed"
  | "security.alert"
  | "integration.booking";

export async function notify(n: { type: NotificationType; title: string; body: string; href?: string; bookingId?: string }) {
  const db = await getDb();
  await db.query(`INSERT INTO notifications (type, title, body, href, booking_id) VALUES ($1,$2,$3,$4,$5)`, [
    n.type,
    n.title,
    n.body,
    n.href ?? null,
    n.bookingId ?? null,
  ]);
}

type Row = { id: string; type: string; title: string; body: string; href: string | null; read_at: unknown; created_at: unknown };
const map = (r: Row): Notification => ({
  id: r.id,
  type: r.type,
  title: r.title,
  body: r.body,
  href: r.href,
  readAt: isoOrNull(r.read_at),
  createdAt: iso(r.created_at),
});

export async function listNotifications(limit = 50, onlyUnread = false): Promise<Notification[]> {
  const db = await getDb();
  const rows = await db.query<Row>(
    `SELECT id::text, type, title, body, href, read_at, created_at FROM notifications
      ${onlyUnread ? "WHERE read_at IS NULL" : ""} ORDER BY created_at DESC LIMIT $1`,
    [Math.min(Math.max(limit, 1), 200)]
  );
  return rows.map(map);
}

export async function unreadCount(): Promise<number> {
  const db = await getDb();
  const [r] = await db.query<{ c: number }>(`SELECT count(*)::int AS c FROM notifications WHERE read_at IS NULL`);
  return r?.c ?? 0;
}

export async function markRead(id: string) {
  const db = await getDb();
  await db.query(`UPDATE notifications SET read_at = now() WHERE id = $1 AND read_at IS NULL`, [id]);
}

export async function markAllRead() {
  const db = await getDb();
  await db.query(`UPDATE notifications SET read_at = now() WHERE read_at IS NULL`);
}
