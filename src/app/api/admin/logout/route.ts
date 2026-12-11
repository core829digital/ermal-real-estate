import { destroySession, getAdmin } from "@/lib/auth/session";
import { guardBrowserPost } from "@/lib/security/guard";
import { json, logSecurityEvent } from "@/lib/security/request";

export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/admin/logout", limit: 30, windowMs: 60_000 });
  if ("error" in g) return g.error;
  const admin = await getAdmin();
  await destroySession();
  if (admin) await logSecurityEvent("auth.logout", "info", { ip: g.ip, path: "/api/admin/logout", detail: { email: admin.email } });
  return json({ ok: true });
}
