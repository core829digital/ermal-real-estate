import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck2, CircleAlert, CircleCheck, Clock3, Hourglass } from "lucide-react";
import { AwaitConfirmation, CancelBooking } from "@/components/checkout/ManageActions";
import { getApartmentBySlug } from "@/lib/data/apartments";
import { canGuestCancel, FREE_CANCELLATION_DAYS, getBookingByManageToken } from "@/lib/data/bookings";
import { addDays, formatDateLong, formatDateWeekday } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "La tua prenotazione", robots: { index: false, follow: false }, referrer: "no-referrer" };

const STATUS = {
  confirmed: { label: "Confermata", icon: CircleCheck, tone: "text-success bg-success/10" },
  pending: { label: "In attesa di pagamento", icon: Hourglass, tone: "text-warning bg-warning/10" },
  cancelled: { label: "Annullata", icon: CircleAlert, tone: "text-danger bg-danger/10" },
  expired: { label: "Scaduta", icon: Clock3, tone: "text-fg-muted bg-fg/5" },
  blocked: { label: "Bloccata", icon: Clock3, tone: "text-fg-muted bg-fg/5" },
} as const;

export default async function ManageBookingPage({ params, searchParams }: PageProps<"/prenotazione/[token]">) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(token)) notFound();
  const b = await getBookingByManageToken(token);
  if (!b) notFound();
  const apt = await getApartmentBySlug(b.apartmentSlug, { includeInactive: true });
  const st = STATUS[b.status];
  const justPaid = sp.esito === "pagato";

  return (
    <section className="container-x pt-36 pb-28 sm:pt-44">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="eyebrow">Prenotazione {b.reference}</p>
          <h1 className="display mt-5 text-5xl sm:text-7xl">
            {b.status === "confirmed" ? (
              <>
                Grazie, {b.guestName.split(" ")[0]}. <em className="text-brand-fg">Vi aspettiamo.</em>
              </>
            ) : b.status === "pending" ? (
              "Quasi fatto."
            ) : (
              "La tua prenotazione"
            )}
          </h1>
          <span className={cn("mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold", st.tone)}>
            <st.icon className="size-4" /> {st.label}
            {b.paymentStatus === "refunded" && " · rimborsata"}
          </span>

          <div className="mt-8 space-y-4">
            {b.status === "pending" && justPaid && <AwaitConfirmation />}
            {b.status === "pending" && !justPaid && b.expiresAt && (
              <p className="text-sm text-fg-muted">Le date restano bloccate per te fino al completamento del pagamento. Se il pagamento non viene completato, la prenotazione scade automaticamente.</p>
            )}
            {b.status === "confirmed" && (
              <p className="max-w-xl leading-relaxed text-fg-muted">
                Ti abbiamo inviato la conferma a <strong className="text-fg">{b.guestEmail}</strong>. Pochi giorni prima dell’arrivo riceverai le indicazioni per raggiungerci e il codice di accesso.
              </p>
            )}
          </div>

          <dl className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
            {[
              ["Arrivo", `${formatDateWeekday(b.checkIn)} · ${site.contacts.checkIn}`],
              ["Partenza", `${formatDateWeekday(b.checkOut)} · ${site.contacts.checkOut}`],
              ["Ospiti", String(b.guests)],
              ["Notti", String(b.nights)],
              ["Totale", formatEuro(b.totalCents)],
              ["Pagamento", b.paymentStatus === "paid" ? "Ricevuto" : b.paymentStatus === "refunded" ? "Rimborsato" : b.paymentStatus === "failed" ? "Non riuscito" : "In attesa"],
            ].map(([k, v]) => (
              <div key={k} className="bg-bg px-5 py-4">
                <dt className="text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">{k}</dt>
                <dd className="mt-1 font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            {canGuestCancel(b) ? (
              <div className="space-y-3">
                <p className="text-sm text-fg-muted">
                  Cancellazione gratuita fino al <strong className="text-fg">{formatDateLong(addDays(b.checkIn, -FREE_CANCELLATION_DAYS))}</strong>.
                </p>
                <CancelBooking token={token} refundable={b.paymentStatus === "paid"} />
              </div>
            ) : b.status === "confirmed" ? (
              <p className="text-sm text-fg-muted">
                Per modifiche scrivici a{" "}
                <a className="font-medium text-brand-fg underline underline-offset-4" href={`mailto:${site.contacts.email}?subject=Prenotazione ${b.reference}`}>
                  {site.contacts.email}
                </a>
                .
              </p>
            ) : (
              <Link href={`/appartamenti/${b.apartmentSlug}`} className="text-sm font-semibold text-brand-fg underline underline-offset-4">
                Verifica nuove date
              </Link>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="overflow-hidden rounded-[2rem] border border-line bg-surface">
            {apt?.photos[0] && (
              <div className="relative aspect-[4/3]">
                <Image src={apt.photos[0].src} alt={apt.photos[0].alt} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              </div>
            )}
            <div className="p-6">
              <p className="eyebrow">{apt?.category}</p>
              <p className="display mt-2 text-4xl">{b.apartmentName}</p>
              <p className="mt-2 text-sm text-fg-muted">{apt?.tagline}</p>
              <p className="mt-5 inline-flex items-center gap-2 text-sm text-fg-muted">
                <CalendarCheck2 className="size-4 text-brand-fg" />
                Conserva questa pagina: è il tuo accesso personale alla prenotazione.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
