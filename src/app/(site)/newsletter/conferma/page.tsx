import type { Metadata } from "next";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { getDb } from "@/lib/db/client";
import { notify } from "@/lib/data/notifications";
import { sha256Hex } from "@/lib/security/crypto";

export const metadata: Metadata = { title: "Conferma iscrizione", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Doppio opt-in: il link (token monouso, salvato solo come hash) attiva l'iscrizione. */
export default async function ConfirmNewsletter({ searchParams }: PageProps<"/newsletter/conferma">) {
  const { token } = await searchParams;
  let ok = false;
  if (typeof token === "string" && /^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    const db = await getDb();
    const rows = await db.query<{ email: string }>(
      `UPDATE newsletter_subscribers SET status='confirmed', confirmed_at=now(), confirm_token_hash=NULL
        WHERE confirm_token_hash=$1 AND status='pending' RETURNING email`,
      [sha256Hex(token)]
    );
    ok = rows.length > 0;
    if (ok) await notify({ type: "newsletter.subscribed", title: "Nuovo iscritto alla newsletter", body: rows[0]!.email, href: "/admin/messaggi?tab=newsletter" });
  }
  return (
    <section className="container-x flex min-h-[80svh] flex-col items-center justify-center pt-32 pb-20 text-center">
      {ok ? <CircleCheck className="size-12 text-success" strokeWidth={1.5} /> : <CircleAlert className="size-12 text-warning" strokeWidth={1.5} />}
      <h1 className="display mt-6 text-6xl">{ok ? "Iscrizione confermata." : "Link non valido o già usato."}</h1>
      <p className="mt-4 max-w-md text-fg-muted">
        {ok ? "Grazie! Riceverai al massimo una email al mese con le storie di stagione e le aperture del calendario." : "Se ti eri già iscritto, la tua iscrizione è attiva. Altrimenti puoi iscriverti di nuovo dal sito."}
      </p>
      <ButtonLink href="/" variant="primary" size="lg" className="mt-10" arrow>
        Torna alla home
      </ButtonLink>
    </section>
  );
}
