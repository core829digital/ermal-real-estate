import "server-only";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";

/**
 * IP del client. Su Vercel `x-forwarded-for` / `x-real-ip` sono impostati
 * dall'edge di Vercel e non sono falsificabili dal client.
 */
export function clientIp(headers: Headers): string {
  const real = headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return "127.0.0.1";
}

/**
 * Protezione CSRF per le API chiamate dal browser: la richiesta deve provenire
 * dallo stesso sito (Origin coerente o Sec-Fetch-Site: same-origin).
 */
export function isSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = req.headers.get("origin");
  if (!origin) return site === "same-origin";
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return o.host === host || o.origin === new URL(env.siteUrl).origin;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Rate limiting a finestra scorrevole (per istanza). In produzione ad alto
// traffico si sostituisce con uno store condiviso (es. Upstash/Redis o Neon).
// ---------------------------------------------------------------------------
type Buckets = Map<string, number[]>;
const g = globalThis as unknown as { __cnRate?: Buckets };
const buckets: Buckets = (g.__cnRate ??= new Map());

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0]!)) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) buckets.clear(); // protezione memoria
  return { ok: true, retryAfter: 0 };
}

// ---------------------------------------------------------------------------
// Cloudflare Turnstile — verifica server-side del token anti-bot
// ---------------------------------------------------------------------------
export async function verifyTurnstile(token: string, ip: string): Promise<{ ok: boolean; reason?: string }> {
  if (!token) return { ok: false, reason: "missing-token" };
  const body = new URLSearchParams({ secret: env.turnstile.secret, response: token, remoteip: ip });
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const data = (await res.json()) as { success: boolean; "error-codes"?: string[] };
    return data.success ? { ok: true } : { ok: false, reason: data["error-codes"]?.join(",") || "rejected" };
  } catch {
    // Con le chiavi di TEST (bozza) non blocchiamo la demo se la rete è assente.
    // Con chiavi reali si fallisce in modo sicuro (fail-closed).
    return env.turnstile.isTest ? { ok: true, reason: "test-mode-offline" } : { ok: false, reason: "siteverify-unreachable" };
  }
}

// ---------------------------------------------------------------------------
// Registro eventi di sicurezza (visibile nel backoffice › Sicurezza)
// ---------------------------------------------------------------------------
export type SecurityKind =
  | "webhook.verified"
  | "webhook.rejected.signature"
  | "webhook.rejected.ip"
  | "webhook.rejected.replay"
  | "webhook.rejected.payload"
  | "webhook.rejected.amount"
  | "quote.tampered"
  | "turnstile.failed"
  | "rate.limited"
  | "csrf.blocked"
  | "auth.login.success"
  | "auth.login.failed"
  | "auth.logout"
  | "integration.signed"
  | "integration.rejected";

export async function logSecurityEvent(
  kind: SecurityKind,
  severity: "info" | "warning" | "critical",
  ctx: { ip?: string; path?: string; detail?: Record<string, unknown> } = {}
): Promise<void> {
  try {
    const db = await getDb();
    await db.query(`INSERT INTO security_events (kind, severity, ip, path, detail) VALUES ($1,$2,$3,$4,$5::jsonb)`, [
      kind,
      severity,
      ctx.ip ?? null,
      ctx.path ?? null,
      JSON.stringify(ctx.detail ?? {}),
    ]);
  } catch (err) {
    console.error("[security] impossibile registrare l'evento", kind, err);
  }
}

/** Risposta JSON uniforme, senza dettagli interni. */
export function json(data: unknown, init: ResponseInit & { headers?: Record<string, string> } = {}): Response {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...init.headers },
  });
}
