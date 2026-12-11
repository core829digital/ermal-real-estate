import { processStripeWebhook } from "@/lib/payments/webhook";
import { clientIp, json } from "@/lib/security/request";

/**
 * Endpoint webhook Stripe.
 * Il corpo viene letto GREZZO (req.text()): la firma HMAC è calcolata da
 * Stripe sui byte esatti, qualsiasi riserializzazione la invaliderebbe.
 * Configurazione su Stripe › Developers › Webhooks:
 *   URL: https://<dominio>/api/webhooks/stripe
 *   Eventi: checkout.session.completed, checkout.session.expired,
 *           checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
 *           payment_intent.payment_failed, charge.refunded
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const result = await processStripeWebhook({
    rawBody,
    signature: req.headers.get("stripe-signature"),
    sourceIp: clientIp(req.headers),
    path: "/api/webhooks/stripe",
  });
  // Non si espongono i dettagli dei controlli all'esterno.
  return json({ received: result.status < 300, outcome: result.status < 300 ? result.outcome : "rejected" }, { status: result.status });
}

export function GET() {
  return json({ error: "Method Not Allowed" }, { status: 405, headers: { allow: "POST" } });
}
