import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { notify } from "@/lib/data/notifications";
import { sendEmail } from "@/lib/email/send";
import { contactAutoReply, contactOwnerAlert } from "@/lib/email/templates";
import { guardBrowserPost, readJson, requireTurnstile } from "@/lib/security/guard";
import { json } from "@/lib/security/request";
import { contactSchema, fieldErrors } from "@/lib/validation";

export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/contact", limit: 4, windowMs: 10 * 60_000 });
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await readJson(req, 16 * 1024);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Controlla i campi evidenziati.", fields: fieldErrors(parsed.error) }, { status: 400 });
  const bot = await requireTurnstile(parsed.data.turnstileToken, g.ip, "/api/contact");
  if (bot) return bot;
  const m = parsed.data;

  const db = await getDb();
  await db.query(`INSERT INTO contact_messages (name, email, phone, subject, message, apartment_slug) VALUES ($1,$2,$3,$4,$5,$6)`, [
    m.name,
    m.email,
    m.phone ?? null,
    m.subject,
    m.message,
    m.apartment ?? null,
  ]);
  await Promise.allSettled([
    notify({ type: "contact.message", title: "Nuovo messaggio dal sito", body: `${m.name} · ${m.subject}`, href: "/admin/messaggi" }),
    sendEmail({ to: m.email, ...contactAutoReply(m.name), template: "contact.autoreply" }),
    sendEmail({ to: env.email.ownerNotify, ...contactOwnerAlert(m), template: "contact.owner_alert" }),
  ]);
  return json({ ok: true });
}
