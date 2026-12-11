"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createManualBooking } from "@/app/admin/actions";
import { Field, Input, Textarea, inputClass } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function ManualBookingForm({ apartments, defaults }: { apartments: { id: string; name: string; guests: number }[]; defaults?: { apartmentId?: string; checkIn?: string } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<"booking" | "block">("booking");
  const [v, setV] = useState({
    apartmentId: defaults?.apartmentId ?? apartments[0]?.id ?? "",
    checkIn: defaults?.checkIn ?? "",
    checkOut: "",
    guests: "2",
    name: "",
    email: "",
    phone: "",
    notes: "",
    paymentStatus: "offline" as "unpaid" | "paid" | "offline",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await createManualBooking({ ...v, kind, name: kind === "block" ? v.name || "Blocco proprietario" : v.name });
      if (r.ok) {
        const id = (r.data as { id: string }).id;
        router.push(`/admin/prenotazioni?id=${id}`);
      } else {
        setErrors(r.fields ?? {});
        setError(r.error);
      }
    });
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6 rounded-3xl border border-line bg-bg p-6 sm:p-8" noValidate>
      <div className="inline-flex rounded-full border border-line p-1" role="radiogroup" aria-label="Tipo">
        {(
          [
            ["booking", "Prenotazione (telefono, email, walk-in)"],
            ["block", "Blocco date (manutenzione, uso privato)"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn("rounded-full px-4 py-2 text-sm font-semibold transition-colors", kind === k ? "bg-fg text-bg" : "text-fg-muted")}>
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Residenza" htmlFor="m-apt" error={errors.apartmentId} className="sm:col-span-2">
          <select id="m-apt" className={inputClass} value={v.apartmentId} onChange={set("apartmentId")}>
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · max {a.guests} ospiti
              </option>
            ))}
          </select>
        </Field>
        <Field label="Arrivo" htmlFor="m-ci" error={errors.checkIn}>
          <Input id="m-ci" type="date" value={v.checkIn} onChange={set("checkIn")} required />
        </Field>
        <Field label="Partenza" htmlFor="m-co" error={errors.checkOut}>
          <Input id="m-co" type="date" value={v.checkOut} min={v.checkIn || undefined} onChange={set("checkOut")} required />
        </Field>
        {kind === "booking" && (
          <>
            <Field label="Nome ospite" htmlFor="m-name" error={errors.name}>
              <Input id="m-name" value={v.name} onChange={set("name")} maxLength={80} />
            </Field>
            <Field label="Ospiti" htmlFor="m-guests" error={errors.guests}>
              <Input id="m-guests" type="number" min={1} max={20} value={v.guests} onChange={set("guests")} />
            </Field>
            <Field label="Email (facoltativa)" htmlFor="m-email" error={errors.email}>
              <Input id="m-email" type="email" value={v.email} onChange={set("email")} />
            </Field>
            <Field label="Telefono (facoltativo)" htmlFor="m-phone" error={errors.phone}>
              <Input id="m-phone" type="tel" value={v.phone} onChange={set("phone")} />
            </Field>
            <Field label="Pagamento" htmlFor="m-pay" className="sm:col-span-2">
              <select id="m-pay" className={inputClass} value={v.paymentStatus} onChange={set("paymentStatus")}>
                <option value="offline">Saldo in struttura / bonifico</option>
                <option value="paid">Già pagata</option>
                <option value="unpaid">Da pagare</option>
              </select>
            </Field>
          </>
        )}
        {kind === "block" && (
          <Field label="Motivo (interno)" htmlFor="m-reason" className="sm:col-span-2">
            <Input id="m-reason" value={v.name} onChange={set("name")} placeholder="Es. manutenzione piscina" maxLength={80} />
          </Field>
        )}
        <Field label="Note interne" htmlFor="m-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea id="m-notes" rows={3} className="min-h-24" value={v.notes} onChange={set("notes")} maxLength={800} />
        </Field>
      </div>
      {error && (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" size="md" loading={pending}>
          {kind === "block" ? "Blocca le date" : "Crea prenotazione"}
        </Button>
        <p className="text-xs text-fg-subtle">Il sistema impedisce sovrapposizioni con altre prenotazioni (vincolo nel database).</p>
      </div>
    </form>
  );
}
