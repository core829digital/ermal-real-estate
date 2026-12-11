import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { randomToken, sha256Hex } from "@/lib/security/crypto";

/**
 * Sessioni admin "opache": il cookie contiene solo un token casuale a 256 bit;
 * nel database si salva esclusivamente il suo hash SHA-256. Un dump del DB non
 * permette quindi di impersonare un amministratore.
 */
export const SESSION_COOKIE = env.isProd ? "__Host-cn_admin" : "cn_admin";
const SESSION_HOURS = 8;

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff";
}

export async function createSession(userId: string, ip: string, userAgent: string) {
  const token = randomToken(32);
  const db = await getDb();
  await db.query(
    `INSERT INTO admin_sessions (token_hash, user_id, ip, user_agent, expires_at) VALUES ($1,$2,$3,$4, now() + ($5 || ' hours')::interval)`,
    [sha256Hex(token), userId, ip, userAgent.slice(0, 300), String(SESSION_HOURS)]
  );
  await db.query(`UPDATE admin_users SET last_login_at = now() WHERE id = $1`, [userId]);
  // pulizia sessioni scadute
  await db.query(`DELETE FROM admin_sessions WHERE expires_at < now()`);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

/** Utente admin della richiesta corrente (memoizzato per richiesta). */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;
  const db = await getDb();
  const [row] = await db.query<AdminUser>(
    `SELECT u.id::text, u.email, u.name, u.role FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256Hex(token)]
  );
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
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.query(`DELETE FROM admin_sessions WHERE token_hash = $1`, [sha256Hex(token)]);
  }
  jar.delete(SESSION_COOKIE);
}
