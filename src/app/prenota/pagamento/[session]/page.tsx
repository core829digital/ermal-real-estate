import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FlaskConical, Lock } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { DemoCheckout } from "@/components/checkout/DemoCheckout";
import { getBooking, getBookingByManageToken } from "@/lib/data/bookings";
import { formatDateWeekday } from "@/lib/dates";
import { paymentsMode } from "@/lib/env";
import { getDemoSession } from "@/lib/payments/checkout";
import { formatEuro } from "@/lib/pricing";

export const metadata: Metadata = { title: "Pagamento (simulazione)", robots: { index: false, follow: false } };

export default async function DemoPaymentPage({ params, searchParams }: PageProps<"/prenota/pagamento/[session]">) {
  if (paymentsMode !== "demo") notFound();
  const [{ session }, sp] = await Promise.all([params, searchParams]);
  const t = typeof sp.t === "string" && /^[A-Za-z0-9_-]{30,60}$/.test(sp.t) ? sp.t : null;
  const s = await getDemoSession(session);
  if (!s || !t) notFound();
  const booking = await getBooking(s.booking_id);
  const owner = await getBookingByManageToken(t);
  // il token deve appartenere alla stessa prenotazione della sessione
  if (!booking || !owner || owner.id !== booking.id) notFound();
  if (s.status === "complete" || booking.status === "confirmed") redirect(`/prenotazione/${t}?esito=pagato`);

  const expired = s.status !== "open" || booking.status === "expired";
  const cancelUrl = `/api/bookings/release?t=${encodeURIComponent(t)}`;

  return (
    <div className="min-h-dvh bg-bg-elev">
      <header className="border-b border-line bg-bg">
        <div className="container-x flex h-16 items-center justify-between">
          <Link href="/" aria-label="Costanorama — home">
            <Logo />
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-warning/15 px-3 py-1.5 text-xs font-semibold text-warning">
            <FlaskConical className="size-3.5" /> Ambiente demo · nessun addebito
          </span>
        </div>
      </header>

      <main className="container-x grid gap-10 py-12 lg:grid-cols-12 lg:py-20">
        <section aria-label="Riepilogo" className="lg:col-span-5">
          <p className="eyebrow">Riepilogo prenotazione</p>
          <h1 className="display mt-4 text-5xl">{booking.apartmentName}</h1>
          <dl className="mt-8 space-y-3 text-sm">
            {[
              ["Riferimento", booking.reference],
              ["Arrivo", formatDateWeekday(booking.checkIn)],
              ["Partenza", formatDateWeekday(booking.checkOut)],
              ["Ospiti", String(booking.guests)],
              ["Intestatario", booking.guestName],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-line pb-3">
                <dt className="text-fg-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between pt-2 text-lg font-semibold">
              <dt>Totale</dt>
              <dd className="tabular-nums">{formatEuro(booking.totalCents)}</dd>
            </div>
          </dl>
          <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-fg-subtle">
            <Lock className="mt-0.5 size-3.5 shrink-0" />
            Le date sono bloccate per te durante il pagamento. La prenotazione diventa confermata solo quando il server riceve e verifica l’evento firmato di pagamento.
          </p>
        </section>

        <section aria-label="Pagamento" className="lg:col-span-6 lg:col-start-7">
          <div className="rounded-[2rem] border border-line bg-surface p-6 shadow-lift sm:p-8">
            <h2 className="text-lg font-semibold">Pagamento simulato</h2>
            <p className="mt-1 text-sm text-fg-muted">Questa pagina sostituisce Stripe Checkout finché non viene configurata la chiave Stripe.</p>
            <div className="mt-6">
              {expired ? (
                <div className="space-y-4">
                  <p className="rounded-2xl bg-warning/10 px-4 py-3 text-sm">La sessione di pagamento è scaduta e le date sono state liberate.</p>
                  <Link href={`/appartamenti/${booking.apartmentSlug}`} className="text-sm font-semibold text-brand-fg underline underline-offset-4">
                    Torna alla residenza
                  </Link>
                </div>
              ) : (
                <DemoCheckout sessionId={s.id} manageToken={t} cancelUrl={cancelUrl} />
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
