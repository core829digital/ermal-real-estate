import { ManualBookingForm } from "@/components/admin/ManualBookingForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listApartments } from "@/lib/data/apartments";
import { isIsoDate } from "@/lib/dates";

export default async function NewBooking({ searchParams }: PageProps<"/admin/prenotazioni/nuova">) {
  await requireAdmin();
  const sp = await searchParams;
  const apartments = await listApartments({ includeInactive: true });
  const apt = typeof sp.residenza === "string" ? sp.residenza : undefined;
  const ci = typeof sp.arrivo === "string" && isIsoDate(sp.arrivo) ? sp.arrivo : undefined;
  return (
    <>
      <PageHeader title="Nuova prenotazione" description="Registra una prenotazione ricevuta per telefono o email, oppure blocca delle date: il calendario pubblico si aggiorna subito." />
      <ManualBookingForm apartments={apartments.map((a) => ({ id: a.id, name: a.name, guests: a.guests }))} defaults={{ apartmentId: apartments.find((a) => a.id === apt)?.id, checkIn: ci }} />
    </>
  );
}
