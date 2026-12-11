import { NextResponse } from "next/server";
import { expireBooking, getBookingByManageToken } from "@/lib/data/bookings";
import { getDb } from "@/lib/db/client";
import { paymentsMode } from "@/lib/env";
import { getStripe } from "@/lib/payments/checkout";
import { clientIp, rateLimit } from "@/lib/security/request";

/**
 * URL di annullamento del checkout: l'ospite ha chiuso il pagamento.
 * Libera SUBITO le date bloccate (invece di attendere la scadenza) così può
 * riprovare, e chiude la sessione Stripe ancora aperta. Agisce solo su una
 * prenotazione "pending" non pagata identificata dal token personale.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ip = clientIp(req.headers);
  const token = url.searchParams.get("t") ?? "";
  const fallback = new URL("/appartamenti", url.origin);
  if (!rateLimit(`release:${ip}`, 20, 60_000).ok || !/^[A-Za-z0-9_-]{30,60}$/.test(token)) return NextResponse.redirect(fallback, 303);

  const booking = await getBookingByManageToken(token);
  if (!booking) return NextResponse.redirect(fallback, 303);

  if (booking.status === "pending" && booking.paymentStatus !== "paid") {
    if (paymentsMode === "stripe" && booking.checkoutSessionId?.startsWith("cs_")) {
      try {
        const stripe = await getStripe();
        await stripe?.checkout.sessions.expire(booking.checkoutSessionId);
      } catch {
        /* sessione già chiusa: nessuna azione */
      }
    }
    await expireBooking(booking.id);
    const db = await getDb();
    await db.query(`UPDATE payments SET status='expired', updated_at=now() WHERE booking_id=$1 AND status='open'`, [booking.id]);
  }

  const back = new URL(`/appartamenti/${booking.apartmentSlug}`, url.origin);
  back.searchParams.set("pagamento", "annullato");
  back.searchParams.set("arrivo", booking.checkIn);
  back.searchParams.set("partenza", booking.checkOut);
  back.searchParams.set("ospiti", String(booking.guests));
  return NextResponse.redirect(back, 303);
}
