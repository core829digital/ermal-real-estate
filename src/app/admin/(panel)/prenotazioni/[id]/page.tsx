import { createHash } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, UserRound } from "lucide-react";
import { BookingActions } from "@/components/admin/BookingActions";
import { InternalNotes } from "@/components/admin/InternalNotes";
import { StayControls } from "@/components/admin/StayControls";
import { Card, PageHeader, PaymentBadge, SOURCE_LABEL, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getBooking } from "@/lib/data/bookings";
import { bookingTimeline } from "@/lib/data/operations";
import { formatDateTime, formatDateWeekday, todayInRome } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { TOURIST_TAX_CENTS_PER_NIGHT, TOURIST_TAX_MAX_NIGHTS } from "@/lib/site";
import { cn, plural } from "@/lib/utils";

const DOT: Record<string, string> = {
  created: "bg-fg",
  check_in: "bg-success",
  check_out: "bg-brand",
  check_in_undo: "bg-warning",
  check_out_undo: "bg-warning",
  payment: "bg-miele",
  status: "bg-fg-muted",
  note: "bg-line-strong",
  notification: "bg-line-strong",
};

export default async function BookingDetail({ params }: PageProps<"/admin/prenotazioni/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const b = await getBooking(id);
  if (!b) notFound();
  const events = await bookingTimeline(b);
  const today = todayInRome();
  const isBlock = b.source === "block";
  const guestKey = b.guestEmail.includes("@") ? createHash("md5").update(b.guestEmail.toLowerCase()).digest("hex") : null;
  const taxNights = Math.min(b.nights, TOURIST_TAX_MAX_NIGHTS);
  const stayState = b.checkedOutAt ? "Partito" : b.checkedInAt ? "In casa" : b.status === "confirmed" && b.checkIn > today ? "In arrivo" : null;

  return (
    <>
      <Link href={`/admin/prenotazioni?id=${b.id}`} className="mb-4 inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Prenotazioni
      </Link>
      <PageHeader
        title={b.guestName}
        description={`${b.reference} · ${b.apartmentName} · ${formatDateWeekday(b.checkIn)} → ${formatDateWeekday(b.checkOut)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={b.status} />
            {!isBlock && <PaymentBadge status={b.paymentStatus} />}
            {stayState && <span className="inline-flex rounded-full bg-brand-mist px-2.5 py-1 text-[0.7rem] font-semibold text-brand-fg">{stayState}</span>}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          {b.status === "confirmed" && !isBlock && (
            <Card title="Soggiorno">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                  <dt className="text-fg-muted">Check-in</dt>
                  <dd className="font-medium">{b.checkedInAt ? formatDateTime(b.checkedInAt) : b.checkIn > today ? `Dal ${formatDateWeekday(b.checkIn)}` : "Da registrare"}</dd>
                  <dt className="text-fg-muted">Check-out</dt>
                  <dd className="font-medium">{b.checkedOutAt ? formatDateTime(b.checkedOutAt) : `Previsto ${formatDateWeekday(b.checkOut)}`}</dd>
                </dl>
                <StayControls id={b.id} checkedInAt={b.checkedInAt} checkedOutAt={b.checkedOutAt} canCheckIn={b.checkIn <= today} />
              </div>
            </Card>
          )}

          <Card title="Note interne" action={<span className="text-xs text-fg-subtle">Mai mostrate all&apos;ospite</span>}>
            <InternalNotes key={b.id} id={b.id} initial={b.internalNotes} />
            {b.notes && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">Richiesta dell&apos;ospite</p>
                <p className="mt-2 text-sm whitespace-pre-wrap">{b.notes}</p>
              </div>
            )}
          </Card>

          <Card title="Cronologia">
            <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[0.3rem] before:w-px before:bg-line">
              {events.map((e, i) => (
                <li key={`${e.at}-${i}`} className="relative pl-7">
                  <span className={cn("absolute top-1.5 left-0 size-2.5 rounded-full ring-4 ring-bg", DOT[e.kind] ?? "bg-line-strong")} />
                  <p className="text-sm font-semibold">{e.title}</p>
                  {e.detail && <p className="text-sm text-fg-muted">{e.detail}</p>}
                  <p className="text-xs text-fg-subtle">
                    {formatDateTime(e.at)}
                    {e.actor && <> · {e.actor}</>}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-28 xl:self-start">
          {!isBlock && (
            <Card title="Ospite" action={guestKey && <Link href={`/admin/ospiti/${guestKey}`} className="text-xs font-semibold text-brand-fg">Scheda ospite</Link>}>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-center gap-3">
                  <UserRound className="size-4 shrink-0 text-fg-subtle" /> {b.guestName} · {plural(b.guests, "ospite", "ospiti")}
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="size-4 shrink-0 text-fg-subtle" />
                  <a href={`mailto:${b.guestEmail}`} className="truncate hover:underline">
                    {b.guestEmail}
                  </a>
                </li>
                {b.guestPhone && (
                  <li className="flex items-center gap-3">
                    <Phone className="size-4 shrink-0 text-fg-subtle" />
                    <a href={`tel:${b.guestPhone.replace(/\s/g, "")}`} className="hover:underline">
                      {b.guestPhone}
                    </a>
                  </li>
                )}
              </ul>
            </Card>
          )}

          {!isBlock && (
            <Card title="Importi">
              <dl className="space-y-2 text-sm">
                {[
                  [`Soggiorno · ${plural(b.nights, "notte", "notti")}`, formatEuro(b.accommodationCents)],
                  ["Pulizie finali", formatEuro(b.cleaningCents)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-fg-muted">{k}</dt>
                    <dd className="tabular-nums">{v}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 border-t border-line pt-2 font-semibold">
                  <dt>Totale</dt>
                  <dd className="tabular-nums">{formatEuro(b.totalCents)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-fg-subtle">
                Tassa di soggiorno da riscuotere in struttura (non inclusa): fino a {formatEuro(TOURIST_TAX_CENTS_PER_NIGHT * taxNights * b.guests)} · {formatEuro(TOURIST_TAX_CENTS_PER_NIGHT)} × {plural(taxNights, "notte", "notti")} × {plural(b.guests, "ospite", "ospiti")}, salvo esenzioni.
              </p>
            </Card>
          )}

          <Card title="Azioni">
            <dl className="mb-5 space-y-2 text-sm">
              {[
                ["Origine", SOURCE_LABEL[b.source]],
                ["Creata", formatDateTime(b.createdAt)],
                ...(b.checkoutSessionId ? [["Sessione pagamento", b.checkoutSessionId]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-fg-muted">{k}</dt>
                  <dd className="truncate text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <BookingActions id={b.id} status={b.status} paymentStatus={b.paymentStatus} seen={b.seenByAdmin} />
          </Card>
        </aside>
      </div>
    </>
  );
}
