import Link from "next/link";
import { Download } from "lucide-react";
import { HandledToggle } from "@/components/admin/HandledToggle";
import { Card, DownloadLink, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, iso, isoOrNull } from "@/lib/db/client";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Msg = { id: string; name: string; email: string; phone: string | null; subject: string; message: string; apartment_slug: string | null; handled: boolean; created_at: unknown };
type Sub = { id: string; email: string; status: string; source: string | null; created_at: unknown; confirmed_at: unknown };

const SUB_STATUS: Record<string, { l: string; c: string }> = {
  confirmed: { l: "Confermato", c: "bg-success/12 text-success" },
  pending: { l: "In attesa di conferma", c: "bg-warning/15 text-warning" },
  unsubscribed: { l: "Disiscritto", c: "bg-fg/8 text-fg-muted" },
};

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messaggi">) {
  await requireAdmin();
  const tab = (await searchParams).tab === "newsletter" ? "newsletter" : "messaggi";
  const db = await getDb();
  const [messages, subs] = await Promise.all([
    db.query<Msg>(`SELECT id::text, name, email, phone, subject, message, apartment_slug, handled, created_at FROM contact_messages ORDER BY handled, created_at DESC LIMIT 200`),
    db.query<Sub>(`SELECT id::text, email, status, source, created_at, confirmed_at FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500`),
  ]);
  const open = messages.filter((m) => !m.handled).length;
  const confirmed = subs.filter((s) => s.status === "confirmed").length;

  const tabs = [
    { key: "messaggi", label: "Messaggi", count: open, href: "/admin/messaggi" },
    { key: "newsletter", label: "Newsletter", count: confirmed, href: "/admin/messaggi?tab=newsletter" },
  ];

  return (
    <>
      <PageHeader
        title="Messaggi"
        description="Richieste dal modulo contatti e iscritti alla newsletter (double opt-in: conta solo chi ha confermato via email)."
        actions={
          tab === "newsletter" && confirmed > 0 ? (
            <DownloadLink href="/admin/export/newsletter">
              <Download className="size-4" /> Esporta iscritti confermati
            </DownloadLink>
          ) : undefined
        }
      />
      <nav className="mb-6 flex gap-2" aria-label="Sezioni">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors", tab === t.key ? "bg-fg text-bg" : "border border-line hover:bg-fg/5")}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === t.key ? "bg-bg/20" : "bg-fg/8")}>{t.count}</span>
          </Link>
        ))}
      </nav>

      {tab === "messaggi" ? (
        messages.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-line p-10 text-center text-sm text-fg-muted">Nessun messaggio ricevuto.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {messages.map((m) => (
              <Card key={m.id} className={cn(m.handled && "opacity-70")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{m.subject}</p>
                    <p className="mt-0.5 truncate text-sm text-fg-muted">
                      {m.name} · <a href={`mailto:${m.email}`} className="text-brand-fg hover:underline">{m.email}</a>
                      {m.phone && <> · <a href={`tel:${m.phone}`} className="hover:underline">{m.phone}</a></>}
                    </p>
                  </div>
                  <time dateTime={iso(m.created_at)} title={formatDateTime(iso(m.created_at))} className="shrink-0 text-xs text-fg-subtle">{relativeTime(iso(m.created_at))}</time>
                </div>
                {/* testo già sanificato in ingresso; React esegue comunque l'escape */}
                <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-fg-muted">{m.message}</p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  {m.apartment_slug ? <span className="rounded-full bg-brand-mist px-3 py-1 text-xs font-medium">Residenza: {m.apartment_slug}</span> : <span />}
                  <div className="flex gap-2">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="inline-flex items-center rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-fg/5">Rispondi</a>
                    <HandledToggle id={m.id} handled={m.handled} />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <Card className="overflow-hidden p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-fg-subtle">
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Stato</th>
                  <th className="px-5 py-3 font-medium">Origine</th>
                  <th className="px-5 py-3 font-medium">Iscrizione</th>
                  <th className="px-5 py-3 font-medium">Conferma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subs.map((s) => {
                  const st = SUB_STATUS[s.status] ?? SUB_STATUS.pending!;
                  const conf = isoOrNull(s.confirmed_at);
                  return (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-medium">{s.email}</td>
                      <td className="px-5 py-3"><span className={cn("rounded-full px-2.5 py-1 text-[0.7rem] font-semibold", st.c)}>{st.l}</span></td>
                      <td className="px-5 py-3 text-fg-muted">{s.source ?? "—"}</td>
                      <td className="px-5 py-3 text-fg-muted tabular-nums">{formatDateTime(iso(s.created_at))}</td>
                      <td className="px-5 py-3 text-fg-muted tabular-nums">{conf ? formatDateTime(conf) : "—"}</td>
                    </tr>
                  );
                })}
                {subs.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-fg-muted">Nessun iscritto.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
