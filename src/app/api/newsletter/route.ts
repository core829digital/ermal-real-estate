import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { sendEmail } from "@/lib/email/send";
import { newsletterConfirm } from "@/lib/email/templates";
import { randomToken, sha256Hex } from "@/lib/security/crypto";
import { guardBrowserPost, readJson, requireTurnstile } from "@/lib/security/guard";
import { json } from "@/lib/security/request";
import { fieldErrors, newsletterSchema } from "@/lib/validation";

/**
 * Iscrizione newsletter con DOPPIO OPT-IN (GDPR): l'indirizzo è attivo solo
 * dopo il clic sul link di conferma. La risposta è identica per indirizzi
 * nuovi o già presenti → nessuna enumerazione degli iscritti.
 */
export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/newsletter", limit: 5, windowMs: 10 * 60_000 });
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await readJson(req, 4096);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Email non valida", fields: fieldErrors(parsed.error) }, { status: 400 });
  const bot = await requireTurnstile(parsed.data.turnstileToken, g.ip, "/api/newsletter");
  if (bot) return bot;

  const token = randomToken(24);
  const db = await getDb();
  const rows = await db.query<{ id: string }>(
    `INSERT INTO newsletter_subscribers (email, status, confirm_token_hash, source) VALUES ($1,'pending',$2,'sito')
     ON CONFLICT (email) DO UPDATE SET confirm_token_hash = EXCLUDED.confirm_token_hash, status = 'pending'
       WHERE newsletter_subscribers.status <> 'confirmed'
     RETURNING id::text`,
    [parsed.data.email, sha256Hex(token)]
  );
  if (rows.length > 0) {
    const url = `${env.siteUrl}/newsletter/conferma?token=${token}`;
    await sendEmail({ to: parsed.data.email, ...newsletterConfirm(url), template: "newsletter.confirm" });
  }
  return json({ ok: true });
}
