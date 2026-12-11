import "server-only";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { signEventHeader } from "@/lib/security/crypto";
import type { Booking } from "@/lib/data/types";

/**
 * Integrazione con la piattaforma prenotazioni CORE829 (bookings.core829.net).
 * Gli eventi in uscita sono firmati con lo stesso schema usato da quella
 * piattaforma: header `X-Core829-Signature: t=<unix>,v1=<hmac-sha256>` sul
 * payload JSON canonico. Senza CORE829_BOOKINGS_URL l'evento viene solo
 * registrato (modalità demo) ed è visibile nel backoffice › Sicurezza.
 */
export type IntegrationEvent = "booking.confirmed" | "booking.cancelled" | "booking.blocked";

export function bookingPayload(event: IntegrationEvent, b: Booking): string {
  return JSON.stringify({
    event,
    data: {
      reference: b.reference,
      apartment: b.apartmentSlug,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      guests: b.guests,
      status: b.status,
      source: b.source,
    },
  });
}

export async function emitIntegrationEvent(event: IntegrationEvent, b: Booking): Promise<void> {
  const payload = bookingPayload(event, b);
  const signature = signEventHeader(env.core829.secret, payload);
  const target = env.core829.url ?? "bookings.core829.net (demo: non inviato)";
  let status = "demo-registrato";
  if (env.core829.url) {
    try {
      const res = await fetch(env.core829.url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-core829-signature": signature, "x-core829-event": event },
        body: payload,
        signal: AbortSignal.timeout(5000),
      });
      status = res.ok ? `inviato (${res.status})` : `errore (${res.status})`;
    } catch {
      status = "errore di rete";
    }
  }
  try {
    const db = await getDb();
    await db.query(
      `INSERT INTO integration_events (direction, event, target, payload, signature, status) VALUES ('outbound',$1,$2,$3,$4,$5)`,
      [event, target, payload, signature, status]
    );
  } catch (err) {
    console.error("[integrations] registrazione evento fallita", err);
  }
}
