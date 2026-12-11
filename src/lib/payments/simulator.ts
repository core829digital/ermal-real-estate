import "server-only";
import { env } from "@/lib/env";
import { randomToken, signEventHeader } from "@/lib/security/crypto";
import { STRIPE_WEBHOOK_IPS_SAMPLE } from "@/lib/security/stripe-ips";
import { processStripeWebhook, type WebhookResult } from "./webhook";

/**
 * Simulatore Stripe (solo modalità demo).
 * Costruisce eventi nel formato ufficiale Stripe, li firma con il segreto
 * webhook e li consegna alla STESSA pipeline di verifica usata in produzione.
 * Serve anche a dimostrare al cliente gli attacchi bloccati.
 */
export function checkoutCompletedEvent(s: { id: string; bookingId: string; reference: string; amountCents: number; paid?: boolean }) {
  return {
    id: `evt_demo_${randomToken(14).replace(/-/g, "_")}`,
    object: "event",
    api_version: "2025-12-15",
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    type: s.paid === false ? "checkout.session.async_payment_failed" : "checkout.session.completed",
    data: {
      object: {
        id: s.id,
        object: "checkout.session",
        amount_total: s.amountCents,
        currency: "eur",
        payment_status: s.paid === false ? "unpaid" : "paid",
        payment_intent: `pi_demo_${randomToken(12).replace(/-/g, "_")}`,
        metadata: { booking_id: s.bookingId, reference: s.reference },
      },
    },
  };
}

export interface DeliveryOptions {
  /** IP sorgente simulato (default: un IP ufficiale Stripe). */
  ip?: string;
  /** Sposta indietro il timestamp firmato (secondi) per simulare un replay. */
  ageSeconds?: number;
  /** Firma con un segreto diverso per simulare un falsario. */
  forgeSecret?: boolean;
}

export async function deliverSimulated(event: object, opts: DeliveryOptions = {}): Promise<WebhookResult> {
  const raw = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000) - (opts.ageSeconds ?? 0);
  const secret = opts.forgeSecret ? `whsec_attacker_${randomToken(8)}` : env.stripe.webhookSecret;
  return processStripeWebhook({
    rawBody: raw,
    signature: signEventHeader(secret, raw, ts),
    sourceIp: opts.ip ?? STRIPE_WEBHOOK_IPS_SAMPLE[0]!,
    path: "/api/webhooks/stripe (simulato)",
    simulated: true,
  });
}

export async function deliverRaw(raw: string, signature: string, ip = STRIPE_WEBHOOK_IPS_SAMPLE[0]!): Promise<WebhookResult> {
  return processStripeWebhook({ rawBody: raw, signature, sourceIp: ip, path: "/api/webhooks/stripe (simulato)", simulated: true });
}
