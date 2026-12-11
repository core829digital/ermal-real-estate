import Link from "next/link";
import { ArrowRight, BedDouble, CalendarCheck, Hourglass, LogIn, LogOut, TrendingUp } from "lucide-react";
import { DemoReset } from "@/components/admin/DemoReset";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { dashboardStats, expireStaleHolds, listBookings } from "@/lib/data/bookings";
import { listNotifications } from "@/lib/data/notifications";
import { addMonths, formatDateShort, formatDateWeekday, relativeTime, todayInRome } from "@/lib/dates";
import { databaseMode, env, isDemo, paymentsMode } from "@/lib/env";
import { formatEuro } from "@/lib/pricing";

/** Saluto in base all'ora di Roma (la struttura è in Toscana, l'admin può essere ovunque). */
function greeting(now = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" }).format(now));
  return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
}

export default async function Dashboard() {
  await requireAdmin();
  await expireStaleHolds();
  const [stats, recent, notes] = await Promise.all([dashboardStats(), listBookings({ limit: 6 }), listNotifications(6)]);
  const today = todayInRome();
  const first = addMonths(`${today.slice(0, 7)}-01`, -5);
  const series = Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(first, i).slice(0, 7);
    return { month: m, cents: stats.revenueByMonth.find((r) => r.month === m)?.cents ?? 0 };
  });

  const kpis = [
    { icon: LogIn, label: "Arrivi nei prossimi 7 giorni", value: String(stats.arrivalsNext7.length) },
    { icon: BedDouble, label: "Ospiti in struttura oggi", value: String(stats.inHouse) },
    { icon: Hourglass, label: "In attesa di pagamento", value: String(stats.pending) },
    { icon: TrendingUp, label: "Occupazione del mese", value: `${Math.round(stats.occupancyMonth * 100)}%` },
    { icon: CalendarCheck, label: "Incassato (arrivi del mese)", value: formatEuro(stats.revenueMonthCents) },
    { icon: LogOut, label: "Partenze nei prossimi 7 giorni", value: String(stats.departuresNext7) },
  ];

  return (
    <>
      <PageHeader title={greeting()} description={`Oggi è ${formatDateWeekday(today)}. ${stats.unseen ? `${stats.unseen} prenotazioni da visionare.` : "Tutto in ordine."}`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-3xl border border-line bg-bg p-5">
            <k.icon className="size-5 text-brand-fg" strokeWidth={1.6} />
            <p className="mt-4 text-3xl font-semibold tabular-nums">{k.value}</p>
            <p className="mt-1 text-sm text-fg-muted">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Ricavi per mese di arrivo" className="xl:col-span-2" action={<span className="text-xs text-fg-subtle">Anno in corso: {formatEuro(stats.revenueYearCents)}</span>}>
          <RevenueChart data={series} currentMonth={today.slice(0, 7)} />
        </Card>
        <Card title="Arrivi in programma" action={<Link href="/admin/calendario" className="text-xs font-semibold text-brand-fg">Calendario</Link>}>
          {stats.arrivalsNext7.length === 0 ? (
            <p className="py-6 text-center text-sm text-fg-subtle">Nessun arrivo nei prossimi 7 giorni.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.arrivalsNext7.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/prenotazioni?id=${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{b.guestName}</span>
                      <span className="block text-xs text-fg-muted">{b.apartmentName} · {b.guests} ospiti</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold">{formatDateShort(b.checkIn)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Ultime prenotazioni" className="xl:col-span-2" action={<Link href="/admin/prenotazioni" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-fg">Tutte <ArrowRight className="size-3" /></Link>}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {recent.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 pr-3">
                      <Link href={`/admin/prenotazioni?id=${b.id}`} className="font-semibold hover:underline">
                        {b.guestName}
                      </Link>
                      <span className="block text-xs text-fg-subtle">{b.reference}</span>
                    </td>
                    <td className="py-3 pr-3 text-fg-muted">{b.apartmentName}</td>
                    <td className="py-3 pr-3 whitespace-nowrap text-fg-muted">{formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)}</td>
                    <td className="py-3 pr-3"><StatusBadge status={b.status} /></td>
                    <td className="py-3 text-right font-semibold tabular-nums">{b.totalCents ? formatEuro(b.totalCents) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-6">
          <Card title="Attività recente" action={<Link href="/admin/notifiche" className="text-xs font-semibold text-brand-fg">Notifiche</Link>}>
            <ul className="space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="flex gap-3">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "bg-line-strong" : n.type === "security.alert" ? "bg-danger" : "bg-brand"}`} />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">{n.title}</span>
                    <span className="block truncate text-xs text-fg-muted">{n.body}</span>
                    <span className="text-[0.68rem] text-fg-subtle">{relativeTime(n.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Stato dei servizi">
            <ul className="space-y-2 text-sm">
              {[
                ["Pagamenti", paymentsMode === "stripe" ? "Stripe collegato" : "Simulazione demo"],
                ["Database", databaseMode === "neon" ? "Neon Postgres" : "In memoria (PGlite)"],
                ["Email", env.email.resendKey ? "Resend collegato" : "Posta in uscita demo"],
                ["Anti-bot", env.turnstile.isTest ? "Turnstile chiavi di test" : "Turnstile attivo"],
                ["Analytics", env.gaId ? "GA4 configurato" : "Non configurato"],
              ].map(([k, v]) => (
                <li key={k} className="flex justify-between gap-3">
                  <span className="text-fg-muted">{k}</span>
                  <span className="text-right font-medium">{v}</span>
                </li>
              ))}
            </ul>
            {isDemo && <DemoReset />}
          </Card>
        </div>
      </div>
    </>
  );
}
