import { z } from "zod";
import { paymentsMode } from "@/lib/env";
import { getBooking } from "@/lib/data/bookings";
import { getDemoSession } from "@/lib/payments/checkout";
import { checkoutCompletedEvent, deliverSimulated } from "@/lib/payments/simulator";
import { guardBrowserPost, readJson } from "@/lib/security/guard";
import { json } from "@/lib/security/request";

const schema = z
  .object({
    sessionId: z.string().regex(/^cs_demo_[A-Za-z0-9_-]{10,40}$/),
    outcome: z.enum(["success", "failure"]),
  })
  .strict();

/**
 * Checkout simulato (attivo SOLO senza chiave Stripe).
 * Genera l'evento nel formato Stripe, lo firma e lo consegna alla pipeline
 * di verifica reale dei webhook: la conferma della prenotazione avviene
 * esclusivamente tramite webhook verificato, esattamente come in produzione.
 */
export async function POST(req: Request) {
  if (paymentsMode !== "demo") return json({ error: "Non disponibile" }, { status: 404 });
  const g = await guardBrowserPost(req, { route: "/api/demo/checkout", limit: 10, windowMs: 60_000 });
  if ("error" in g) return g.error;

  let body: unknown;
  try {
    body = await readJson(req, 1024);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "Sessione non valida" }, { status: 400 });

  const session = await getDemoSession(parsed.data.sessionId);
  if (!session) return json({ error: "Sessione inesistente" }, { status: 404 });
  if (session.status !== "open") return json({ error: "Sessione già chiusa o scaduta" }, { status: 409 });
  const booking = await getBooking(session.booking_id);
  if (!booking) return json({ error: "Prenotazione inesistente" }, { status: 404 });

  const event = checkoutCompletedEvent({
    id: session.id,
    bookingId: booking.id,
    reference: booking.reference,
    amountCents: session.amount_cents,
    paid: parsed.data.outcome === "success",
  });
  const result = await deliverSimulated(event);
  return json({ ok: result.status < 300, outcome: result.outcome, checks: result.checks }, { status: result.status < 300 ? 200 : 400 });
}
