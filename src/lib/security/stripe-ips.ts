import "server-only";

/**
 * IP da cui Stripe invia i webhook.
 * Fonte ufficiale: https://stripe.com/files/ips/ips_webhooks.json
 * (lista verificata l'11/12/2026). A runtime la lista viene aggiornata dalla
 * fonte ufficiale ogni 24 h; in caso di errore si usa questa copia statica.
 */
const STATIC_STRIPE_WEBHOOK_IPS = [
  "3.18.12.63",
  "3.69.109.8",
  "3.120.168.93",
  "3.130.192.231",
  "13.235.14.237",
  "13.235.122.149",
  "18.211.135.69",
  "35.154.171.200",
  "35.157.207.129",
  "52.15.183.38",
  "54.88.130.119",
  "54.88.130.237",
  "54.187.174.169",
  "54.187.205.235",
  "54.187.216.72",
];

const g = globalThis as unknown as { __cnStripeIps?: { ips: Set<string>; fetchedAt: number } };

async function currentList(): Promise<Set<string>> {
  const cached = g.__cnStripeIps;
  if (cached && Date.now() - cached.fetchedAt < 86_400_000) return cached.ips;
  try {
    const res = await fetch("https://stripe.com/files/ips/ips_webhooks.json", { signal: AbortSignal.timeout(3000), cache: "no-store" });
    const data = (await res.json()) as { WEBHOOKS?: string[] };
    if (Array.isArray(data.WEBHOOKS) && data.WEBHOOKS.length > 0 && data.WEBHOOKS.every((ip) => /^[\d.]+$/.test(ip))) {
      g.__cnStripeIps = { ips: new Set(data.WEBHOOKS), fetchedAt: Date.now() };
      return g.__cnStripeIps.ips;
    }
  } catch {
    /* rete non disponibile: si usa la lista statica */
  }
  g.__cnStripeIps = { ips: new Set(STATIC_STRIPE_WEBHOOK_IPS), fetchedAt: Date.now() };
  return g.__cnStripeIps.ips;
}

export async function isStripeWebhookIp(ip: string): Promise<boolean> {
  const normalized = ip.replace(/^::ffff:/, "");
  return (await currentList()).has(normalized);
}

export const STRIPE_WEBHOOK_IPS_SAMPLE = STATIC_STRIPE_WEBHOOK_IPS;
