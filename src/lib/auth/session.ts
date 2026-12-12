import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { databaseMode, env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { hmacSha256Hex, randomToken, safeEqual, sha256Hex } from "@/lib/security/crypto";

/**
 * Sessioni admin con cookie FIRMATO (HMAC-SHA256), verificabile da qualsiasi
 * istanza del server: su Vercel ogni funzione serverless è un processo
 * separato, quindi la sessione non può dipendere dalla memoria di chi ha
 * gestito il login.
 *
 *  - Con Neon (database condiviso) si richiede ANCHE la riga in admin_sessions:
 *    il logout revoca subito il token e nel DB c'è solo l'hash SHA-256 dell'id.
 *  - Con PGlite (demo, memoria per istanza) basta la firma valida e non scaduta.
 *
 * La chiave di firma unisce APP_SECRET e la password di bootstrap dell'admin:
 * se APP_SECRET non è ancora impostato, il cookie resta comunque infalsificabile
 * per chi non conosce la password; cambiarla chiude tutte le sessioni.
 */
const COOKIE_SECURE = "__Host-cn_admin"; // solo HTTPS: nessun sottodominio, path "/"
const COOKIE_PLAIN = "cn_admin"; // sviluppo locale in http
const SESSION_HOURS = 8;
const VERSION = "v1";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff";
}

type Payload = { sid: string; sub: string; exp: number };

const signingKey = () => sha256Hex(`${env.appSecret}\u0000admin-session\u0000${env.admin.password}`);

function sign(p: Payload): string {
  const body = `${VERSION}.${Buffer.from(JSON.stringify(p), "utf8").toString("base64url")}`;
  return `${body}.${hmacSha256Hex(signingKey(), body)}`;
}

function verify(token: string): Payload | null {
  if (token.length > 512) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const body = `${parts[0]}.${parts[1]}`;
  if (!safeEqual(parts[2]!, hmacSha256Hex(signingKey(), body))) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[1]!, "base64url").toString("utf8")) as Partial<Payload>;
    if (typeof p.sid !== "string" || typeof p.sub !== "string" || typeof p.exp !== "number") return null;
    if (p.exp * 1000 <= Date.now()) return null;
    return { sid: p.sid, sub: p.sub, exp: p.exp };
  } catch {
    return null;
  }
}

/** Nome del cookie: `__Host-` (Secure) su HTTPS, semplice solo in http locale. */
export const sessionCookieName = (secure: boolean) => (secure ? COOKIE_SECURE : COOKIE_PLAIN);

/** HTTPS reale della richiesta (anche dietro il proxy di Vercel). */
export function isSecureRequest(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
}

/** Cancella un cookie: per `__Host-` il browser accetta la cancellazione solo con gli stessi attributi (Secure, path "/"). */
function clearCookie(jar: Awaited<ReturnType<typeof cookies>>, name: string) {
  jar.set(name, "", { httpOnly: true, secure: name === COOKIE_SECURE, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function createSession(user: { id: string; email: string }, ip: string, userAgent: string, secure: boolean) {
  const sid = randomToken(32);
  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  const db = await getDb();
  await db.query(
    `INSERT INTO admin_sessions (token_hash, user_id, ip, user_agent, expires_at) VALUES ($1,$2,$3,$4, to_timestamp($5))`,
    [sha256Hex(sid), user.id, ip, userAgent.slice(0, 300), exp]
  );
  await db.query(`UPDATE admin_users SET last_login_at = now() WHERE id = $1`, [user.id]);
  await db.query(`DELETE FROM admin_sessions WHERE expires_at < now()`); // pulizia sessioni scadute
  const jar = await cookies();
  if (!secure) clearCookie(jar, COOKIE_SECURE); // niente doppioni tra http e https
  else clearCookie(jar, COOKIE_PLAIN);
  jar.set(sessionCookieName(secure), sign({ sid, sub: user.email.toLowerCase(), exp }), {
    httpOnly: true,
    secure,
    sameSite: "lax", // "lax": il cookie viaggia anche aprendo un link al backoffice (es. dall'email di notifica)
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

/** Utente admin della richiesta corrente (memoizzato per richiesta). */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE_SECURE)?.value ?? jar.get(COOKIE_PLAIN)?.value;
  const p = token ? verify(token) : null;
  if (!p) return null;
  const db = await getDb();
  if (databaseMode === "neon") {
    const [row] = await db.query<AdminUser>(
      `SELECT u.id::text, u.email, u.name, u.role FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now() AND lower(u.email) = $2`,
      [sha256Hex(p.sid), p.sub]
    );
    return row ?? null;
  }
  const [row] = await db.query<AdminUser>(`SELECT id::text, email, name, role FROM admin_users WHERE lower(email) = $1`, [p.sub]);
  return row ?? null;
});

/** Guardia per pagine e Server Action del backoffice. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SECURE)?.value ?? jar.get(COOKIE_PLAIN)?.value;
  const p = token ? verify(token) : null;
  if (p) {
    const db = await getDb();
    await db.query(`DELETE FROM admin_sessions WHERE token_hash = $1`, [sha256Hex(p.sid)]);
  }
  if (jar.has(COOKIE_SECURE)) clearCookie(jar, COOKIE_SECURE);
  if (jar.has(COOKIE_PLAIN)) clearCookie(jar, COOKIE_PLAIN);
}

/** Destinazione dopo il login: solo percorsi interni del backoffice (niente open redirect). */
export function safeAdminPath(raw: unknown): string {
  if (typeof raw !== "string" || raw.length > 200) return "/admin";
  if (!/^\/admin(?:[/?#]|$)/.test(raw) || raw.startsWith("/admin/login") || raw.includes("//") || raw.includes("\\")) return "/admin";
  return raw;
}
