import "server-only";
import { env } from "@/lib/env";
import { bookingSecrets, getBooking } from "@/lib/data/bookings";
import { notify } from "@/lib/data/notifications";
import { sendEmail } from "@/lib/email/send";
import { bookingCancelledGuest, bookingConfirmedGuest, bookingOwnerAlert } from "@/lib/email/templates";
import { emitIntegrationEvent } from "@/lib/integrations/core829";
import { formatDateShort } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";

/** Effetti collaterali dopo una conferma: email, centro notifiche, integrazioni. */
export async function onBookingConfirmed(bookingId: string) {
  const b = await getBooking(bookingId);
  if (!b) return;
  const { manageToken } = await bookingSecrets(bookingId);
  const manageUrl = manageToken ? `${env.siteUrl}/prenotazione/${manageToken}` : `${env.siteUrl}/contatti`;
  const guestMail = bookingConfirmedGuest(b, manageUrl);
  const ownerMail = bookingOwnerAlert(b, `${env.siteUrl}/admin/prenotazioni?id=${b.id}`);
  await Promise.allSettled([
    sendEmail({ to: b.guestEmail, ...guestMail, template: "booking.confirmed" }),
    sendEmail({ to: env.email.ownerNotify, ...ownerMail, template: "booking.owner_alert" }),
    notify({
      type: "booking.confirmed",
      title: `Nuova prenotazione · ${b.apartmentName}`,
      body: `${b.guestName} · ${formatDateShort(b.checkIn)} → ${formatDateShort(b.checkOut)} · ${formatEuro(b.totalCents)} pagati`,
      href: `/admin/prenotazioni?id=${b.id}`,
      bookingId: b.id,
    }),
    emitIntegrationEvent("booking.confirmed", b),
  ]);
}

export async function onBookingCancelled(bookingId: string, by: "guest" | "admin") {
  const b = await getBooking(bookingId);
  if (!b) return;
  await Promise.allSettled([
    b.guestEmail.includes("@") ? sendEmail({ to: b.guestEmail, ...bookingCancelledGuest(b), template: "booking.cancelled" }) : Promise.resolve(),
    notify({
      type: "booking.cancelled",
      title: `Prenotazione annullata${by === "guest" ? " dall’ospite" : ""}`,
      body: `${b.reference} · ${b.apartmentName} · ${formatDateShort(b.checkIn)} → ${formatDateShort(b.checkOut)}`,
      href: `/admin/prenotazioni?id=${b.id}`,
      bookingId: b.id,
    }),
    emitIntegrationEvent("booking.cancelled", b),
  ]);
}
