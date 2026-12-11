import { z } from "zod";
import { bookingSecrets, cancelBooking, canGuestCancel, getBookingByManageToken } from "@/lib/data/bookings";
import { refundIfPossible } from "@/lib/payments/checkout";
import { onBookingCancelled } from "@/lib/services/booking-events";
import { guardBrowserPost, readJson } from "@/lib/security/guard";
import { json } from "@/lib/security/request";

const schema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{30,60}$/) }).strict();

/** Annullamento da parte dell'ospite tramite il link personale (bearer token). */
export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/bookings/cancel", limit: 5, windowMs: 10 * 60_000 });
  if ("error" in g) return g.error;
  let body: unknown;
  try {
    body = await readJson(req, 1024);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "Link non valido" }, { status: 400 });

  const booking = await getBookingByManageToken(parsed.data.token);
  if (!booking) return json({ error: "Prenotazione non trovata" }, { status: 404 });
  if (!canGuestCancel(booking)) {
    return json({ error: "La cancellazione online non è più disponibile per questa prenotazione: contattaci." }, { status: 422 });
  }
  const { paymentIntentId } = await bookingSecrets(booking.id);
  let refunded = false;
  if (booking.paymentStatus === "paid") {
    try {
      refunded = await refundIfPossible(paymentIntentId);
    } catch (e) {
      console.error("[cancel] rimborso non riuscito", e);
    }
  }
  await cancelBooking(booking.id, { refunded });
  await onBookingCancelled(booking.id, "guest");
  return json({ ok: true, refunded });
}
