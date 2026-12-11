import { z } from "zod";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { getApartmentBySlug } from "@/lib/data/apartments";
import { pricedApartment } from "@/lib/data/rates";
import { adminCreateBooking, BookingError } from "@/lib/data/bookings";
import { notify } from "@/lib/data/notifications";
import { computeQuote } from "@/lib/pricing";
import { verifyEventHeader } from "@/lib/security/crypto";
import { clientIp, json, logSecurityEvent, rateLimit } from "@/lib/security/request";
import { isoDate, slugSchema } from "@/lib/validation";

/**
 * Webhook IN ENTRATA dalla piattaforma CORE829 Bookings.
 * Ogni richiesta deve avere `X-Core829-Signature: t=<unix>,v1=<hmac>` valida
 * (HMAC-SHA256 sul corpo grezzo, tolleranza 5 minuti anti-replay).
 * Evento supportato nella bozza: `availability.block` → blocca le date
 * (prenotazione ricevuta da un altro canale) così il calendario resta allineato.
 */
const eventSchema = z
  .object({
    event: z.literal("availability.block"),
    data: z
      .object({
        reference: z.string().regex(/^[A-Za-z0-9_-]{3,40}$/),
        apartment: slugSchema,
        checkIn: isoDate,
        checkOut: isoDate,
        guests: z.number().int().min(1).max(20).default(1),
        channel: z.string().regex(/^[a-z0-9 ._-]{2,30}$/i).optional(),
      })
      .strict(),
  })
  .strict();

const PATH = "/api/integrations/core829";

export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!rateLimit(`${PATH}:${ip}`, 60, 60_000).ok) return json({ error: "rate_limited" }, { status: 429 });

  const raw = await req.text();
  if (raw.length > 16 * 1024) return json({ error: "payload_too_large" }, { status: 413 });

  const signature = req.headers.get("x-core829-signature");
  const check = verifyEventHeader(env.core829.secret, raw, signature);
  if (!check.ok) {
    await logSecurityEvent("integration.rejected", "critical", { ip, path: PATH, detail: { reason: check.reason } });
    return json({ error: "invalid_signature" }, { status: 401 });
  }

  let parsed;
  try {
    parsed = eventSchema.safeParse(JSON.parse(raw));
  } catch {
    return json({ error: "invalid_json" }, { status: 400 });
  }
  if (!parsed.success) return json({ error: "invalid_event" }, { status: 422 });
  const { data } = parsed.data;

  const db = await getDb();
  const record = (status: string) =>
    db.query(`INSERT INTO integration_events (direction, event, target, payload, signature, status) VALUES ('inbound',$1,$2,$3,$4,$5)`, [
      parsed.data.event,
      PATH,
      raw,
      signature ?? "",
      status,
    ]);

  const apartment = await getApartmentBySlug(data.apartment);
  if (!apartment) {
    await record("rifiutato: residenza inesistente");
    return json({ error: "unknown_apartment" }, { status: 404 });
  }
  try {
    const booking = await adminCreateBooking({
      apartment,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      guests: data.guests,
      name: `CORE829 · ${data.channel ?? "canale esterno"} · ${data.reference}`,
      kind: "block",
      source: "core829",
      paymentStatus: "offline",
      quote: computeQuote(await pricedApartment(apartment), data.checkIn, data.checkOut, Math.min(data.guests, apartment.guests)),
    });
    await record("accettato");
    await notify({
      type: "integration.booking",
      title: "Date bloccate da CORE829",
      body: `${apartment.name} · ${data.checkIn} → ${data.checkOut}`,
      href: `/admin/prenotazioni?id=${booking.id}`,
      bookingId: booking.id,
    });
    return json({ ok: true, reference: booking.reference }, { status: 201 });
  } catch (e) {
    if (e instanceof BookingError) {
      await record(`conflitto: ${e.code}`);
      return json({ error: e.code }, { status: 409 });
    }
    await record("errore interno");
    throw e;
  }
}

export function GET() {
  return json({ error: "method_not_allowed" }, { status: 405, headers: { allow: "POST" } });
}
