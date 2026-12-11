"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postJson } from "@/components/forms/fields";
import { useLenis } from "@/components/motion/SmoothScroll";
import { Button } from "@/components/ui/Button";

/** Attende la conferma del webhook (la pagina si aggiorna da sola). */
export function AwaitConfirmation() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      router.refresh();
      if (n >= 20) window.clearInterval(id);
    }, 2000);
    return () => window.clearInterval(id);
  }, [router]);
  return (
    <p className="flex items-center gap-3 text-sm text-fg-muted" role="status">
      <span className="size-4 animate-spin rounded-full border-2 border-brand border-r-transparent" />
      Stiamo ricevendo la conferma del pagamento da Stripe…
    </p>
  );
}

export function CancelBooking({ token, refundable }: { token: string; refundable: boolean }) {
  const router = useRouter();
  const lenis = useLenis();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  // porta il pannello di conferma al centro dello schermo quando si apre
  const reveal = (el: HTMLDivElement | null) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -window.innerHeight / 3, duration: 0.8 });
    else el.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const [error, setError] = useState<string | null>(null);

  const cancel = async () => {
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson("/api/bookings/cancel", { token });
    setBusy(false);
    if (ok) router.refresh();
    else setError(data.error ?? "Impossibile annullare. Contattaci.");
  };

  if (!confirm)
    return (
      <Button variant="outline" size="md" onClick={() => setConfirm(true)}>
        Annulla la prenotazione
      </Button>
    );
  return (
    <div ref={reveal} className="rounded-2xl border border-danger/30 bg-danger/5 p-5">
      <p className="font-semibold">Confermi l’annullamento?</p>
      <p className="mt-1 text-sm text-fg-muted">{refundable ? "Riceverai il rimborso completo sullo stesso metodo di pagamento entro 5–10 giorni lavorativi." : "L’operazione non è reversibile."}</p>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="primary" size="md" loading={busy} onClick={cancel} className="!bg-danger !text-white">
          Sì, annulla
        </Button>
        <Button variant="ghost" size="md" onClick={() => setConfirm(false)} disabled={busy}>
          Mantieni la prenotazione
        </Button>
      </div>
    </div>
  );
}
