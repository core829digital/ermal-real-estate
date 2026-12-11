import "server-only";
import { env, paymentsMode } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { verifyEventHeader } from "@/lib/security/crypto";
import { isStripeWebhookIp } from "@/lib/security/stripe-ips";
import { logSecurityEvent } from "@/lib/security/request";
import { confirmPaidBooking, expireBooking, getBooking, markPaymentFailed, markRefunded } from "@/lib/data/bookings";
import { notify } from "@/lib/data/notifications";
import { onBookingConfirmed } from "@/lib/services/booking-events";
import { getStripe } from "./checkout";

export interface WebhookInput {
  rawBody: string;
  signature: string | null;
  sourceIp: string;
  path: string;
  /** true quando l'evento arriva dal simulatore interno (modalità demo). */
  simulated?: boolean;
}

export interface WebhookCheck {
  name: string;
  ok: boolean | null; // null = controllo non applicabile in questa modalità
  detail: string;
}

export interface WebhookResult {
  status: number;
  outcome: string;
  eventId?: string;
  eventType?: string;
  checks: WebhookCheck[];
}

const MAX_BODY = 256 * 1024;

type StripeEventLike = {
  id: string;
  type: string;
  livemode?: boolean;
  data: { object: Record<string, unknown> };
};

/**
 * Pipeline di verifica dei webhook Stripe — ogni livello deve passare:
 *  1. IP di provenienza nella allowlist ufficiale Stripe
 *  2. dimensione del payload
 *  3. firma HMAC-SHA256 dell'header `Stripe-Signature` sul corpo GREZZO
 *  4. timestamp firmato entro 5 minuti (anti-replay)
 *  5. conferma dell'evento interrogando l'API Stripe (events.retrieve)
 *  6. idempotenza: ogni event.id viene elaborato una sola volta
 *  7. coerenza di business: sessione, importo e valuta = prenotazione salvata
 */
export async function processStripeWebhook(input: WebhookInput): Promise<WebhookResult> {
  const checks: WebhookCheck[] = [];
  const ctx = { ip: input.sourceIp, path: input.path };

  // 1 — IP allowlist
  if (env.stripe.ipAllowlist === "enforce") {
    const allowed = await isStripeWebhookIp(input.sourceIp);
    checks.push({ name: "IP allowlist Stripe", ok: allowed, detail: allowed ? `${input.sourceIp} è un IP webhook ufficiale Stripe` : `${input.sourceIp} non è un IP Stripe` });
    if (!allowed) {
      await logSecurityEvent("webhook.rejected.ip", "critical", { ...ctx, detail: { reason: "ip_not_allowlisted", simulated: !!input.simulated } });
      return { status: 403, outcome: "Rifiutato: IP non autorizzato", checks };
    }
  } else {
    checks.push({ name: "IP allowlist Stripe", ok: null, detail: "Disattivata (STRIPE_WEBHOOK_IP_ALLOWLIST=off)" });
  }

  // 2 — dimensione
  const sizeOk = Buffer.byteLength(input.rawBody, "utf8") <= MAX_BODY;
  checks.push({ name: "Dimensione payload", ok: sizeOk, detail: sizeOk ? "≤ 256 KB" : "oltre 256 KB" });
  if (!sizeOk) {
    await logSecurityEvent("webhook.rejected.payload", "warning", { ...ctx, detail: { reason: "too_large" } });
    return { status: 413, outcome: "Rifiutato: payload troppo grande", checks };
  }

  // 3+4 — firma e anti-replay
  const sig = verifyEventHeader(env.stripe.webhookSecret, input.rawBody, input.signature, 300);
  if (!sig.ok) {
    const replay = sig.reason === "timestamp_outside_tolerance";
    checks.push({ name: "Firma HMAC Stripe-Signature", ok: replay ? null : false, detail: replay ? "Non valutata: timestamp fuori finestra" : `Non valida (${sig.reason})` });
    checks.push({ name: "Finestra anti-replay (5 min)", ok: replay ? false : null, detail: replay ? "Timestamp firmato troppo vecchio: possibile replay" : "—" });
    await logSecurityEvent(replay ? "webhook.rejected.replay" : "webhook.rejected.signature", "critical", {
      ...ctx,
      detail: { reason: sig.reason, simulated: !!input.simulated },
    });
    return { status: 400, outcome: replay ? "Rifiutato: replay rilevato" : "Rifiutato: firma non valida", checks };
  }
  checks.push({ name: "Firma HMAC Stripe-Signature", ok: true, detail: "HMAC-SHA256 verificato (confronto a tempo costante)" });
  checks.push({ name: "Finestra anti-replay (5 min)", ok: true, detail: `Firmato ${Math.max(0, Math.floor(Date.now() / 1000) - sig.timestamp)} s fa` });

  // struttura
  let event: StripeEventLike;
  try {
    event = JSON.parse(input.rawBody) as StripeEventLike;
    if (typeof event.id !== "string" || !/^evt_[A-Za-z0-9_]+$/.test(event.id) || typeof event.type !== "string" || !event.data?.object) {
      throw new Error("shape");
    }
  } catch {
    checks.push({ name: "Struttura evento", ok: false, detail: "JSON non conforme" });
    await logSecurityEvent("webhook.rejected.payload", "warning", { ...ctx, detail: { reason: "malformed" } });
    return { status: 400, outcome: "Rifiutato: evento malformato", checks };
  }
  checks.push({ name: "Struttura evento", ok: true, detail: `${event.type} · ${event.id}` });

  // 5 — conferma presso Stripe
  if (paymentsMode === "stripe" && !input.simulated) {
    try {
      const stripe = (await getStripe())!;
      const confirmed = await stripe.events.retrieve(event.id);
      if (confirmed.type !== event.type) throw new Error("type mismatch");
      event = confirmed as unknown as StripeEventLike; // fonte di verità: l'API Stripe
      checks.push({ name: "Conferma presso API Stripe", ok: true, detail: "Evento esistente e identico su Stripe" });
    } catch {
      checks.push({ name: "Conferma presso API Stripe", ok: false, detail: "Evento non riconosciuto da Stripe" });
      await logSecurityEvent("webhook.rejected.signature", "critical", { ...ctx, detail: { reason: "event_not_found_on_stripe", id: event.id } });
      return { status: 400, outcome: "Rifiutato: evento non confermato da Stripe", checks, eventId: event.id };
    }
  } else {
    checks.push({ name: "Conferma presso API Stripe", ok: null, detail: "Simulazione demo: attiva con chiave Stripe reale" });
  }

  // 6 — idempotenza (claim atomico dell'event.id)
  const db = await getDb();
  const claimed = await db.query<{ id: string }>(
    `INSERT INTO webhook_events (id, provider, type, status) VALUES ($1,'stripe',$2,'processed') ON CONFLICT (id) DO NOTHING RETURNING id`,
    [event.id, event.type]
  );
  if (claimed.length === 0) {
    checks.push({ name: "Idempotenza (event.id)", ok: true, detail: "Evento già elaborato: ignorato senza effetti" });
    await logSecurityEvent("webhook.rejected.replay", "warning", { ...ctx, detail: { reason: "duplicate_event", id: event.id } });
    return { status: 200, outcome: "Duplicato ignorato (idempotente)", checks, eventId: event.id, eventType: event.type };
  }
  checks.push({ name: "Idempotenza (event.id)", ok: true, detail: "Prima ricezione" });

  // 7 — logica di business
  try {
    const result = await handleEvent(event, checks, ctx);
    await db.query(`UPDATE webhook_events SET status=$2, booking_id=$3, detail=$4 WHERE id=$1`, [
      event.id,
      result.ignored ? "ignored" : result.ok ? "processed" : "failed",
      result.bookingId ?? null,
      result.outcome,
    ]);
    if (result.ok) await logSecurityEvent("webhook.verified", "info", { ...ctx, detail: { id: event.id, type: event.type, simulated: !!input.simulated } });
    return { status: result.ok ? 200 : 422, outcome: result.outcome, checks, eventId: event.id, eventType: event.type };
  } catch (err) {
    // rilascia il claim: Stripe ritenterà la consegna
    await db.query(`DELETE FROM webhook_events WHERE id=$1`, [event.id]);
    console.error("[webhook] errore di elaborazione", err);
    return { status: 500, outcome: "Errore interno: Stripe ritenterà", checks, eventId: event.id };
  }
}

async function handleEvent(
  event: StripeEventLike,
  checks: WebhookCheck[],
  ctx: { ip: string; path: string }
): Promise<{ ok: boolean; outcome: string; bookingId?: string; ignored?: boolean }> {
  const obj = event.data.object as {
    id?: string;
    amount_total?: number;
    currency?: string;
    payment_status?: string;
    payment_intent?: string | null;
    metadata?: Record<string, string>;
  };
  const bookingId = obj.metadata?.booking_id;

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const booking = bookingId && /^[0-9a-f-]{36}$/.test(bookingId) ? await getBooking(bookingId) : null;
      const okSession = !!booking && booking.checkoutSessionId === obj.id;
      const okAmount = !!booking && obj.amount_total === booking.totalCents && (obj.currency ?? "").toLowerCase() === "eur";
      const okPaid = obj.payment_status === "paid";
      checks.push({ name: "Sessione ↔ prenotazione", ok: okSession, detail: okSession ? `Rif. ${booking!.reference}` : "Sessione non associata alla prenotazione" });
      checks.push({
        name: "Importo e valuta",
        ok: okAmount,
        detail: booking ? `Atteso ${booking.totalCents} EUR-cent · ricevuto ${obj.amount_total ?? "?"} ${obj.currency ?? ""}` : "—",
      });
      if (!okSession || !okAmount) {
        await logSecurityEvent("webhook.rejected.amount", "critical", { ...ctx, detail: { id: event.id, bookingId, amount: obj.amount_total } });
        await notify({ type: "security.alert", title: "Webhook di pagamento rifiutato", body: `Evento ${event.id}: importo o sessione non coerenti con la prenotazione.`, href: "/admin/sicurezza" });
        return { ok: false, outcome: "Rifiutato: importo/sessione non coerenti", bookingId };
      }
      if (!okPaid) return { ok: true, outcome: "In attesa di pagamento asincrono", bookingId, ignored: true };
      const res = await confirmPaidBooking(booking!.id, obj.payment_intent ?? null);
      const db = await getDb();
      await db.query(`UPDATE payments SET status='complete', payment_intent_id=$2, updated_at=now() WHERE id=$1`, [obj.id, obj.payment_intent ?? null]);
      if (res === "confirmed") await onBookingConfirmed(booking!.id);
      if (res === "conflict_refund_needed") {
        await notify({
          type: "payment.failed",
          title: "Pagamento ricevuto su date non più libere",
          body: `${booking!.reference}: il blocco era scaduto e le date sono state prese. Serve un rimborso.`,
          href: `/admin/prenotazioni?id=${booking!.id}`,
          bookingId: booking!.id,
        });
      }
      checks.push({ name: "Prenotazione", ok: res !== "not_found", detail: res });
      return { ok: true, outcome: res === "already_confirmed" ? "Già confermata" : res === "confirmed" ? "Prenotazione confermata" : "Rimborso necessario", bookingId };
    }
    case "checkout.session.expired": {
      if (bookingId) await expireBooking(bookingId);
      const db = await getDb();
      if (obj.id) await db.query(`UPDATE payments SET status='expired', updated_at=now() WHERE id=$1`, [obj.id]);
      return { ok: true, outcome: "Sessione scaduta: date liberate", bookingId };
    }
    case "checkout.session.async_payment_failed":
    case "payment_intent.payment_failed": {
      if (bookingId) {
        await markPaymentFailed(bookingId);
        await notify({ type: "payment.failed", title: "Pagamento non riuscito", body: `Prenotazione ${obj.metadata?.reference ?? bookingId}`, href: `/admin/prenotazioni?id=${bookingId}`, bookingId });
      }
      return { ok: true, outcome: "Pagamento fallito registrato", bookingId };
    }
    case "charge.refunded": {
      if (bookingId) await markRefunded(bookingId);
      return { ok: true, outcome: "Rimborso registrato", bookingId };
    }
    default:
      return { ok: true, outcome: `Evento ${event.type} non gestito: ignorato`, ignored: true };
  }
}
