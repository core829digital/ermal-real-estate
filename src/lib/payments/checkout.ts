import "server-only";
import { env, paymentsMode } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { randomToken } from "@/lib/security/crypto";
import { formatDateShort } from "@/lib/dates";
import { attachCheckoutSession } from "@/lib/data/bookings";
import type { Apartment, Booking } from "@/lib/data/types";

let stripeClient: import("stripe").default | null = null;
export async function getStripe() {
  if (!env.stripe.secretKey) return null;
  if (!stripeClient) {
    const Stripe = (await import("stripe")).default;
    stripeClient = new Stripe(env.stripe.secretKey, { maxNetworkRetries: 2, timeout: 15000 });
  }
  return stripeClient;
}

/**
 * Crea la sessione di pagamento per una prenotazione in attesa.
 *  - Stripe: Checkout Session ospitata da Stripe (PCI-DSS a carico di Stripe).
 *  - Demo: sessione simulata con lo stesso ciclo di vita (open → complete/expired).
 * L'importo arriva SOLO dalla prenotazione salvata nel database.
 */
export async function createCheckout(booking: Booking, apartment: Pick<Apartment, "name" | "slug">, origin: string, manageToken: string) {
  const successUrl = `${origin}/prenotazione/${manageToken}?esito=pagato`;
  // annullando, le date bloccate vengono liberate subito (vedi /api/bookings/release)
  const cancelUrl = `${origin}/api/bookings/release?t=${encodeURIComponent(manageToken)}`;

  if (paymentsMode === "stripe") {
    const stripe = (await getStripe())!;
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: booking.guestEmail,
        client_reference_id: booking.id,
        locale: "it",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: booking.totalCents,
              product_data: {
                name: `${apartment.name} · ${booking.nights} notti`,
                description: `${formatDateShort(booking.checkIn)} → ${formatDateShort(booking.checkOut)} · ${booking.guests} ospiti · Rif. ${booking.reference}`,
              },
            },
          },
        ],
        metadata: { booking_id: booking.id, reference: booking.reference },
        payment_intent_data: { metadata: { booking_id: booking.id, reference: booking.reference } },
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        success_url: successUrl,
        cancel_url: cancelUrl,
      },
      { idempotencyKey: `checkout-${booking.id}` }
    );
    await recordPayment(session.id, "stripe", booking);
    await attachCheckoutSession(booking.id, session.id);
    return { url: session.url!, sessionId: session.id };
  }

  const sessionId = `cs_demo_${randomToken(18)}`;
  await recordPayment(sessionId, "demo", booking);
  await attachCheckoutSession(booking.id, sessionId);
  return { url: `${origin}/prenota/pagamento/${sessionId}?t=${encodeURIComponent(manageToken)}`, sessionId };
}

async function recordPayment(id: string, provider: "stripe" | "demo", b: Booking) {
  const db = await getDb();
  await db.query(
    `INSERT INTO payments (id, provider, booking_id, amount_cents, currency, status) VALUES ($1,$2,$3,$4,'EUR','open')
     ON CONFLICT (id) DO NOTHING`,
    [id, provider, b.id, b.totalCents]
  );
}

export async function getDemoSession(id: string) {
  if (!/^cs_demo_[A-Za-z0-9_-]{10,40}$/.test(id)) return null;
  const db = await getDb();
  const [row] = await db.query<{ id: string; booking_id: string; amount_cents: number; status: string }>(
    `SELECT id, booking_id::text, amount_cents, status FROM payments WHERE id=$1 AND provider='demo'`,
    [id]
  );
  return row ?? null;
}

/** Rimborso (Stripe reale) — in demo lo stato viene solo aggiornato. */
export async function refundIfPossible(paymentIntentId: string | null): Promise<boolean> {
  if (paymentsMode !== "stripe" || !paymentIntentId) return paymentsMode === "demo";
  const stripe = (await getStripe())!;
  await stripe.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey: `refund-${paymentIntentId}` });
  return true;
}
