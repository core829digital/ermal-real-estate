import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { Card, PageHeader, PaymentBadge, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getGuest } from "@/lib/data/operations";
import { formatDateLong, formatDateShort } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { plural } from "@/lib/utils";

export default async function GuestPage({ params }: PageProps<"/admin/ospiti/[key]">) {
  await requireAdmin();
  const { key } = await params;
  const data = await getGuest(key);
  if (!data) notFound();
  const { guest: g, bookings } = data;
  const notes = bookings.filter((b) => b.internalNotes);

  const stats = [
    ["Soggiorni confermati", String(g.stays)],
    ["Notti", String(g.nights)],
    ["Pagato in totale", formatEuro(g.spentCents)],
    ["Cliente dal", formatDateLong(g.firstStay)],
  ];

  return (
    <>
      <Link href="/admin/ospiti" className="mb-4 inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Ospiti
      </Link>
      <PageHeader
        title={g.name}
        description={g.nextStay ? `Prossimo soggiorno: ${formatDateLong(g.nextStay)}.` : `Ultimo soggiorno: ${formatDateLong(g.lastStay)}.`}
        actions={
          <>
            <a href={`mailto:${g.email}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5">
              <Mail className="size-4" /> Scrivi
            </a>
            {g.phone && (
              <a href={`tel:${g.phone.replace(/\s/g, "")}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5">
                <Phone className="size-4" /> Chiama
              </a>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-3xl border border-line bg-bg p-5">
            <p className="text-2xl font-semibold tabular-nums">{v}</p>
            <p className="mt-1 text-sm text-fg-muted">{k}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card title="Prenotazioni" className="overflow-hidden">
          <ul className="divide-y divide-line">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/prenotazioni/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:opacity-80">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {b.apartmentName} <span className="font-normal text-fg-subtle">· {b.reference}</span>
                    </span>
                    <span className="block text-xs text-fg-muted">
                      {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {plural(b.nights, "notte", "notti")} · {plural(b.guests, "ospite", "ospiti")}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusBadge status={b.status} />
                    <PaymentBadge status={b.paymentStatus} />
                    <span className="w-20 text-right text-sm font-semibold tabular-nums">{formatEuro(b.totalCents)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-6">
          <Card title="Contatti">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Email</dt>
                <dd className="truncate font-medium">{g.email}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Telefono</dt>
                <dd className="font-medium">{g.phone ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Newsletter</dt>
                <dd className="font-medium">{g.newsletter === "confirmed" ? "Iscritto" : g.newsletter === "pending" ? "In attesa di conferma" : g.newsletter === "unsubscribed" ? "Disiscritto" : "Non iscritto"}</dd>
              </div>
            </dl>
          </Card>
          <Card title="Note dello staff">
            {notes.length === 0 ? (
              <p className="text-sm text-fg-subtle">Nessuna nota sulle prenotazioni di questo ospite.</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((b) => (
                  <li key={b.id} className="text-sm">
                    <p className="text-xs font-semibold text-fg-subtle">
                      {b.apartmentName} · {formatDateShort(b.checkIn)}
                    </p>
                    <p className="whitespace-pre-wrap">{b.internalNotes}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
