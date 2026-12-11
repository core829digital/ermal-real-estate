import "server-only";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  template: string;
}

/**
 * Invio email transazionali.
 *  - Con RESEND_API_KEY: invio reale tramite Resend (piano gratuito 3.000 email/mese).
 *  - Senza: l'email viene salvata nella "posta in uscita" demo (backoffice › Email)
 *    con l'HTML definitivo, così il cliente vede esattamente cosa riceverebbe.
 * Un errore di invio non blocca mai la prenotazione: viene registrato e notificato.
 */
export async function sendEmail(mail: OutgoingEmail): Promise<void> {
  let status: "sent" | "demo" | "failed" = "demo";
  let providerId: string | null = null;
  let error: string | null = null;

  if (env.email.resendKey) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(env.email.resendKey);
      const { data, error: err } = await resend.emails.send({
        from: env.email.from,
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
      });
      if (err) throw new Error(err.message);
      status = "sent";
      providerId = data?.id ?? null;
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message.slice(0, 300) : "errore sconosciuto";
    }
  }

  try {
    const db = await getDb();
    await db.query(
      `INSERT INTO email_outbox (to_email, subject, template, html, status, provider_id, error) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [mail.to, mail.subject, mail.template, mail.html, status, providerId, error]
    );
  } catch (e) {
    console.error("[email] impossibile registrare l'email in uscita", e);
  }
}
