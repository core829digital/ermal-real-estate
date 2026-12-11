import { getAdmin } from "@/lib/auth/session";
import { listNotifications, unreadCount } from "@/lib/data/notifications";
import { json } from "@/lib/security/request";

/** Polling del Notification Center (solo amministratori autenticati). */
export async function GET() {
  const admin = await getAdmin();
  if (!admin) return json({ error: "unauthorized" }, { status: 401 });
  const [items, unread] = await Promise.all([listNotifications(12), unreadCount()]);
  return json({ unread, items });
}
