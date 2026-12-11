import { getApartmentBySlug } from "@/lib/data/apartments";
import { pricedApartment } from "@/lib/data/rates";
import { BookingError, createPendingBooking, validateStay } from "@/lib/data/bookings";
import { notify } from "@/lib/data/notifications";
import { formatDateShort } from "@/lib/dates";
import { createCheckout } from "@/lib/payments/checkout";
import { computeQuote } from "@/lib/pricing";
import { guardBrowserPost, readJson, requireTurnstile } from "@/lib/security/guard";
import { signQuote, verifyQuote } from "@/lib/security/quote-token";
import { json, logSecurityEvent } from "@/lib/security/request";
import { bookingRequestSchema, fieldErrors } from "@/lib/validation";

/**
 * Creazione prenotazione + sessione di pagamento.
 * Controlli in ordine: stessa origine → rate limit → schema/sanitizzazione →
 * Turnstile → firma del preventivo (header) → regole di business →
 * ricalcolo prezzo lato server → inserimento atomico (vincolo anti-overbooking).
 */
export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/bookings", limit: 8, windowMs: 10 * 60_000 });
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await readJson(req, 8192);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Controlla i campi evidenziati.", fields: fieldErrors(parsed.error) }, { status: 400 });
  const bot = await requireTurnstile(parsed.data.turnstileToken, g.ip, "/api/bookings");
  if (bot) return bot;
  const d = parsed.data;

  // Firma del preventivo: header obbligatorio e coerente con il corpo.
  const claims = await verifyQuote(req.headers.get("x-quote-signature"));
  if (!claims || claims.apt !== d.apartment || claims.ci !== d.checkIn || claims.co !== d.checkOut || claims.g !== d.guests) {
    await logSecurityEvent("quote.tampered", "critical", {
      ip: g.ip,
      path: "/api/bookings",
      detail: { reason: claims ? "claims_mismatch" : "invalid_or_expired_signature" },
    });
    return json({ error: "Il preventivo è scaduto o non è valido. Aggiorna le date e riprova.", code: "quote_invalid" }, { status: 409 });
  }

  const apartment = await getApartmentBySlug(d.apartment);
  if (!apartment) return json({ error: "Residenza non trovata" }, { status: 404 });

  try {
    validateStay(apartment, d.checkIn, d.checkOut, d.guests);
  } catch (e) {
    if (e instanceof BookingError) return json({ error: e.message, code: e.code }, { status: 422 });
    throw e;
  }

  // Il prezzo si ricalcola SEMPRE sui dati correnti: se è cambiato, si chiede conferma.
  const quote = computeQuote(await pricedApartment(apartment), d.checkIn, d.checkOut, d.guests);
  if (quote.totalCents !== claims.total) {
    // nuovo token firmato sul prezzo aggiornato: l'ospite conferma e reinvia
    const token = await signQuote({ apt: apartment.slug, ci: d.checkIn, co: d.checkOut, g: d.guests, total: quote.totalCents });
    return json({ error: "Il prezzo è stato aggiornato. Controlla il nuovo totale.", code: "price_changed", quote, token }, { status: 409 });
  }

  try {
    const { booking, manageToken } = await createPendingBooking({
      apartment,
      checkIn: d.checkIn,
      checkOut: d.checkOut,
      guests: d.guests,
      name: d.name,
      email: d.email,
      phone: d.phone,
      notes: d.notes,
      quote,
    });
    const origin = new URL(req.url).origin;
    const checkout = await createCheckout(booking, apartment, origin, manageToken);
    await notify({
      type: "booking.created",
      title: `Prenotazione in attesa di pagamento`,
      body: `${booking.guestName} · ${apartment.name} · ${formatDateShort(booking.checkIn)} → ${formatDateShort(booking.checkOut)}`,
      href: `/admin/prenotazioni?id=${booking.id}`,
      bookingId: booking.id,
    });
    return json({ reference: booking.reference, checkoutUrl: checkout.url }, { status: 201 });
  } catch (e) {
    if (e instanceof BookingError) return json({ error: e.message, code: e.code }, { status: 409 });
    console.error("[bookings] errore", e);
    return json({ error: "Non è stato possibile completare la prenotazione. Riprova tra poco." }, { status: 500 });
  }
}
