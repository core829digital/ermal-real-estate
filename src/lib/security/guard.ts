import "server-only";
import { clientIp, isSameOrigin, json, logSecurityEvent, rateLimit, verifyTurnstile } from "./request";

/**
 * Guardia comune per le POST chiamate dal browser:
 * stessa origine (anti-CSRF) → rate limit per IP → (opzionale) Turnstile.
 * Restituisce una Response di errore oppure il contesto della richiesta.
 */
export async function guardBrowserPost(
  req: Request,
  opts: { route: string; limit: number; windowMs: number; turnstileToken?: string | null }
): Promise<{ error: Response } | { ip: string }> {
  const ip = clientIp(req.headers);
  if (!isSameOrigin(req)) {
    await logSecurityEvent("csrf.blocked", "warning", { ip, path: opts.route });
    return { error: json({ error: "Origine della richiesta non valida." }, { status: 403 }) };
  }
  const rl = rateLimit(`${opts.route}:${ip}`, opts.limit, opts.windowMs);
  if (!rl.ok) {
    await logSecurityEvent("rate.limited", "warning", { ip, path: opts.route });
    return {
      error: json({ error: `Troppe richieste. Riprova tra ${rl.retryAfter} secondi.` }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } }),
    };
  }
  if (opts.turnstileToken !== undefined) {
    const err = await requireTurnstile(opts.turnstileToken ?? "", ip, opts.route);
    if (err) return { error: err };
  }
  return { ip };
}

/**
 * Verifica Turnstile separata: si esegue DOPO la validazione dello schema,
 * così un form incompleto riceve gli errori di campo e non un falso "bot".
 */
export async function requireTurnstile(token: string, ip: string, route: string): Promise<Response | null> {
  const ts = await verifyTurnstile(token, ip);
  if (ts.ok) return null;
  await logSecurityEvent("turnstile.failed", "warning", { ip, path: route, detail: { reason: ts.reason } });
  return json({ error: "Verifica anti-bot non superata. Ricarica la pagina e riprova.", code: "turnstile" }, { status: 403 });
}

/** Legge il corpo JSON con limite di dimensione (anti payload abnormi). */
export async function readJson(req: Request, maxBytes = 32 * 1024): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) throw new Error("payload_too_large");
  const text = await req.text();
  if (text.length > maxBytes) throw new Error("payload_too_large");
  return JSON.parse(text);
}
