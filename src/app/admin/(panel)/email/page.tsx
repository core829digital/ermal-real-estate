import Link from "next/link";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, iso } from "@/lib/db/client";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

type Row = { id: string; to_email: string; subject: string; template: string; status: string; error: string | null; created_at: unknown };
const STATUS: Record<string, { l: string; c: string }> = {
  sent: { l: "Inviata", c: "bg-success/12 text-success" },
  demo: { l: "Demo · non inviata", c: "bg-brand/15 text-brand-fg" },
  failed: { l: "Errore", c: "bg-danger/12 text-danger" },
};

export default async function EmailPage({ searchParams }: PageProps<"/admin/email">) {
  await requireAdmin();
  const { id } = await searchParams;
  const db = await getDb();
  const rows = await db.query<Row>(`SELECT id::text, to_email, subject, template, status, error, created_at FROM email_outbox ORDER BY created_at DESC LIMIT 200`);
  const selectedId = typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : rows[0]?.id;
  const [selected] = selectedId ? await db.query<Row & { html: string }>(`SELECT id::text, to_email, subject, template, status, error, created_at, html FROM email_outbox WHERE id=$1`, [selectedId]) : [];

  return (
    <>
      <PageHeader
        title="Email inviate"
        description={
          env.email.resendKey
            ? "Registro di tutte le email transazionali inviate tramite Resend."
            : "Modalità demo: le email vengono generate e archiviate qui ma non spedite. Collegando Resend partono davvero, identiche."
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
        <Card className="max-h-[75vh] overflow-y-auto p-2 sm:p-2" >
          {rows.length === 0 && <p className="p-8 text-center text-sm text-fg-muted">Nessuna email.</p>}
          <ul className="space-y-1" data-lenis-prevent>
            {rows.map((r) => {
              const st = STATUS[r.status] ?? STATUS.demo!;
              return (
                <li key={r.id}>
                  <Link
                    href={`/admin/email?id=${r.id}`}
                    aria-current={r.id === selectedId ? "true" : undefined}
                    className={cn("block rounded-2xl px-4 py-3 transition-colors", r.id === selectedId ? "bg-brand-mist" : "hover:bg-fg/5")}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{r.subject}</p>
                      <time className="shrink-0 text-xs text-fg-subtle" dateTime={iso(r.created_at)}>{relativeTime(iso(r.created_at))}</time>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="truncate text-xs text-fg-muted">{r.to_email}</p>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold", st.c)}>{st.l}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
        {selected ? (
          <Card className="flex min-h-[75vh] flex-col">
            <dl className="mb-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="text-fg-subtle">A</dt>
              <dd className="font-medium">{selected.to_email}</dd>
              <dt className="text-fg-subtle">Oggetto</dt>
              <dd className="font-medium">{selected.subject}</dd>
              <dt className="text-fg-subtle">Modello</dt>
              <dd><code className="rounded bg-fg/5 px-1.5 py-0.5 text-xs">{selected.template}</code></dd>
              <dt className="text-fg-subtle">Data</dt>
              <dd>{formatDateTime(iso(selected.created_at))}</dd>
              {selected.error && (<><dt className="text-danger">Errore</dt><dd className="text-danger">{selected.error}</dd></>)}
            </dl>
            {/* sandbox vuoto: nessuno script, nessuna navigazione, origine opaca.
                Gli URL assoluti del sito diventano relativi solo in anteprima (stessa origine, CSP 'self'). */}
            <iframe title={`Anteprima: ${selected.subject}`} sandbox="" srcDoc={selected.html.replaceAll(`${env.siteUrl}/`, "/")} className="w-full flex-1 rounded-2xl border border-line bg-white" />
          </Card>
        ) : (
          <Card><p className="py-16 text-center text-sm text-fg-muted">Seleziona un&apos;email per l&apos;anteprima.</p></Card>
        )}
      </div>
    </>
  );
}
