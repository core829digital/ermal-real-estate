import { createSession, isSecureRequest } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { hashPassword, randomToken, verifyPassword } from "@/lib/security/crypto";
import { guardBrowserPost, readJson, requireTurnstile } from "@/lib/security/guard";
import { json, logSecurityEvent, rateLimit } from "@/lib/security/request";
import { loginSchema } from "@/lib/validation";

// hash fittizio: tempi di risposta uguali anche se l'utente non esiste (anti user-enumeration)
let dummy: Promise<string> | null = null;
const dummyHash = () => (dummy ??= hashPassword(randomToken(16)));

export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/admin/login", limit: 8, windowMs: 15 * 60_000 });
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await readJson(req, 4096);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Email o password non validi." }, { status: 400 });
  const bot = await requireTurnstile(parsed.data.turnstileToken, g.ip, "/api/admin/login");
  if (bot) return bot;

  // limite anche per account, contro attacchi distribuiti su più IP
  if (!rateLimit(`login-account:${parsed.data.email}`, 10, 15 * 60_000).ok) {
    await logSecurityEvent("rate.limited", "warning", { ip: g.ip, path: "/api/admin/login", detail: { account: parsed.data.email } });
    return json({ error: "Troppi tentativi. Riprova tra qualche minuto." }, { status: 429 });
  }

  const db = await getDb();
  const [user] = await db.query<{ id: string; email: string; password_hash: string }>(`SELECT id::text, email, password_hash FROM admin_users WHERE lower(email) = lower($1)`, [parsed.data.email]);
  const valid = await verifyPassword(parsed.data.password, user?.password_hash ?? (await dummyHash()));
  if (!user || !valid) {
    await logSecurityEvent("auth.login.failed", "warning", { ip: g.ip, path: "/api/admin/login", detail: { email: parsed.data.email } });
    return json({ error: "Email o password non validi." }, { status: 401 });
  }
  await createSession(user, g.ip, req.headers.get("user-agent") ?? "", isSecureRequest(req));
  await logSecurityEvent("auth.login.success", "info", { ip: g.ip, path: "/api/admin/login", detail: { email: parsed.data.email } });
  return json({ ok: true });
}
