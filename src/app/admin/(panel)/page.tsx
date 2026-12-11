import Link from "next/link";
import { ArrowRight, ArrowDownRight, ArrowUpRight, BedDouble, CalendarCheck, CheckCircle2, Eye, Hourglass, LogIn, LogOut, MessagesSquare, Sparkles, TrendingUp } from "lucide-react";
import { DemoReset } from "@/components/admin/DemoReset";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { StayControls } from "@/components/admin/StayControls";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { dashboardStats, expireStaleHolds, listBookings } from "@/lib/data/bookings";
import { listNotifications } from "@/lib/data/notifications";
import { housekeepingBoard, movements, openMessagesCount, pendingStayActions } from "@/lib/data/operations";
import type { Booking } from "@/lib/data/types";
import { addMonths, formatDateShort, formatDateWeekday, relativeTime, todayInRome } from "@/lib/dates";
import { databaseMode, env, isDemo, paymentsMode } from "@/lib/env";
import { formatEuro } from "@/lib/pricing";
import { PENDING_HOLD_MINUTES } from "@/lib/site";
import { cn, plural } from "@/lib/utils";

/** Saluto in base all'ora di Roma (la struttura è in Toscana, l'admin può essere ovunque). */
function greeting(now = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" }).format(now));
  return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
}


function StayList({ items, empty, today, kind }: { items: Booking[]; empty: string; today: string; kind: "in" | "out" }) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-fg-subtle">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((b) => (
        <li key={b.id} className="flex items-center justify-between gap-3 py-3">
          <Link href={`/admin/prenotazioni/${b.id}`} className="min-w-0 hover:opacity-80">
            <span className="block truncate text-sm font-semibold">{b.guestName}</span>
            <span className="block truncate text-xs text-fg-muted">
              {b.apartmentName} · {plural(b.guests, "ospite", "ospiti")} · {kind === "in" ? `fino al ${formatDateShort(b.checkOut)}` : `dal ${formatDateShort(b.checkIn)}`}
            </span>
          </Link>
          <StayControls id={b.id} checkedInAt={b.checkedInAt} checkedOutAt={b.checkedOutAt} canCheckIn={b.checkIn <= today} size="sm" />
        </li>
      ))}
    </ul>
  );
}

export default async function Dashboard() {
  await requireAdmin();
  await expireStaleHolds();
  const today = todayInRome();
  const [stats, recent, notes, week, pending, board, openMessages] = await Promise.all([
    dashboardStats(),
    listBookings({ limit: 6, order: "created" }),
    listNotifications(6),
    movements(today, 7),
    pendingStayActions(),
    housekeepingBoard(),
    openMessagesCount(),
  ]);
  const first = addMonths(`${today.slice(0, 7)}-01`, -5);
  const series = Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(first, i).slice(0, 7);
    return { month: m, cents: stats.revenueByMonth.find((r) => r.month === m)?.cents ?? 0 };
  });

  const todayMoves = week[0]!;
  const lateCheckIns = pending.toCheckIn.filter((b) => b.checkIn < today);
  const lateCheckOuts = pending.toCheckOut.filter((b) => b.checkOut < today);
  const dirty = board.filter((c) => c.status === "dirty" || c.status === "in_progress");
  const urgentTurnovers = board.filter((c) => (c.sameDayTurnover || c.arrivalToday) && c.status !== "inspected" && c.status !== "clean");
  const units = board.length;

  const todo = [
    { show: urgentTurnovers.length > 0, icon: Sparkles, tone: "danger", label: `${plural(urgentTurnovers.length, "residenza", "residenze")} da preparare per un arrivo di oggi`, detail: urgentTurnovers.map((c) => c.apartmentName).join(", "), href: "/admin/pulizie" },
    { show: lateCheckIns.length > 0, icon: LogIn, tone: "warning", label: `${plural(lateCheckIns.length, "check-in", "check-in")} dei giorni scorsi non registrati`, detail: lateCheckIns.map((b) => b.guestName).join(", "), href: "/admin/movimenti" },
    { show: lateCheckOuts.length > 0, icon: LogOut, tone: "warning", label: `${plural(lateCheckOuts.length, "check-out", "check-out")} da chiudere`, detail: lateCheckOuts.map((b) => b.guestName).join(", "), href: "/admin/movimenti" },
    { show: dirty.length - urgentTurnovers.length > 0, icon: Sparkles, tone: "neutral", label: `${plural(dirty.length - urgentTurnovers.length, "residenza", "residenze")} da pulire`, detail: dirty.filter((c) => !urgentTurnovers.includes(c)).map((c) => c.apartmentName).join(", "), href: "/admin/pulizie" },
    { show: stats.unseen > 0, icon: Eye, tone: "brand", label: `${plural(stats.unseen, "prenotazione nuova", "prenotazioni nuove")} da visionare`, detail: null, href: "/admin/prenotazioni" },
    { show: stats.pending > 0, icon: Hourglass, tone: "neutral", label: `${plural(stats.pending, "pagamento", "pagamenti")} in corso`, detail: `Date bloccate per ${PENDING_HOLD_MINUTES} minuti durante il pagamento`, href: "/admin/prenotazioni?stato=pending" },
    { show: openMessages > 0, icon: MessagesSquare, tone: "brand", label: `${plural(openMessages, "messaggio", "messaggi")} da gestire`, detail: null, href: "/admin/messaggi" },
  ].filter((t) => t.show);
  const TONE: Record<string, string> = {
    danger: "bg-danger/12 text-danger",
    warning: "bg-warning/15 text-warning",
    brand: "bg-brand/15 text-brand-fg",
    neutral: "bg-fg/8 text-fg-muted",
  };

  const kpis = [
    { icon: BedDouble, label: "Ospiti in struttura oggi", value: String(stats.inHouse) },
    { icon: TrendingUp, label: "Occupazione del mese", value: `${Math.round(stats.occupancyMonth * 100)}%` },
    { icon: CalendarCheck, label: "Incassato (arrivi del mese)", value: formatEuro(stats.revenueMonthCents) },
    { icon: LogIn, label: "Arrivi nei prossimi 7 giorni", value: String(stats.arrivalsNext7.length) },
  ];

  const summary = [
    todayMoves.arrivals.length ? plural(todayMoves.arrivals.length, "arrivo", "arrivi") : null,
    todayMoves.departures.length ? plural(todayMoves.departures.length, "partenza", "partenze") : null,
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={greeting()}
        description={`Oggi è ${formatDateWeekday(today)}. ${summary.length ? `In programma: ${summary.join(" e ")}.` : "Nessun movimento in programma oggi."} ${todo.length ? `${plural(todo.length, "cosa", "cose")} da fare.` : "Tutto in ordine."}`}
        actions={
          <Link href="/admin/movimenti" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5">
            Arrivi e partenze <ArrowRight className="size-4" />
          </Link>
        }
      />

      {/* Oggi: la prima cosa che serve la mattina */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card title={`Arrivi di oggi · ${todayMoves.arrivals.length}`} action={<ArrowDownRight className="size-4 text-brand-fg" aria-hidden />}>
          <StayList items={todayMoves.arrivals} empty="Nessun arrivo oggi." today={today} kind="in" />
        </Card>
        <Card title={`Partenze di oggi · ${todayMoves.departures.length}`} action={<ArrowUpRight className="size-4 text-brand-fg" aria-hidden />}>
          <StayList items={todayMoves.departures} empty="Nessuna partenza oggi." today={today} kind="out" />
        </Card>
        <Card title="Da fare">
          {todo.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <CheckCircle2 className="size-6 text-success" strokeWidth={1.6} />
              <p className="text-sm text-fg-muted">Tutto in ordine.</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {todo.map((t) => (
                <li key={t.label}>
                  <Link href={t.href} className="-mx-2 flex items-start gap-3 rounded-2xl p-2 transition-colors hover:bg-fg/[0.04]">
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", TONE[t.tone])}>
                      <t.icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 pt-1 text-sm">
                      <span className="block font-medium">{t.label}</span>
                      {t.detail && <span className="block truncate text-xs text-fg-muted">{t.detail}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* La settimana in una riga */}
      <Card title="Prossimi 7 giorni" className="mt-6" action={<Link href="/admin/calendario" className="text-xs font-semibold text-brand-fg">Calendario</Link>}>
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {week.map((d, i) => {
            const occ = units ? d.stays.length / units : 0;
            return (
              <li key={d.date} className={cn("rounded-2xl border p-2 sm:p-3", i === 0 ? "border-fg/25 bg-fg/[0.03]" : "border-line")}>
                <p className="text-[0.68rem] font-semibold tracking-wide text-fg-subtle uppercase">{i === 0 ? "Oggi" : formatDateWeekday(d.date).split(" ")[0]}</p>
                <p className="text-sm font-semibold tabular-nums">{formatDateShort(d.date)}</p>
                <dl className="mt-2 space-y-0.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-1">
                    <dt className="text-fg-muted">
                      <span className="hidden sm:inline">Arrivi</span>
                      <span className="sm:hidden" aria-hidden>↓</span>
                    </dt>
                    <dd className={cn("font-semibold", !d.arrivals.length && "text-fg-subtle")}>{d.arrivals.length}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <dt className="text-fg-muted">
                      <span className="hidden sm:inline">Partenze</span>
                      <span className="sm:hidden" aria-hidden>↑</span>
                    </dt>
                    <dd className={cn("font-semibold", !d.departures.length && "text-fg-subtle")}>{d.departures.length}</dd>
                  </div>
                </dl>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-fg/8" role="img" aria-label={`Occupate ${d.stays.length} su ${units}`}>
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(occ * 100)}%` }} />
                </div>
                <p className="mt-1 text-[0.68rem] text-fg-subtle tabular-nums">
                  {d.stays.length}/{units} <span className="hidden sm:inline">occupate</span>
                </p>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-3xl border border-line bg-bg p-5">
            <k.icon className="size-5 text-brand-fg" strokeWidth={1.6} />
            <p className="mt-4 text-3xl font-semibold tabular-nums">{k.value}</p>
            <p className="mt-1 text-sm text-fg-muted">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card
          title="Ricavi per mese di arrivo"
          className="xl:col-span-2"
          action={
            <Link href="/admin/report" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-fg">
              Report · {formatEuro(stats.revenueYearCents)} nell&apos;anno <ArrowRight className="size-3" />
            </Link>
          }
        >
          <RevenueChart data={series} currentMonth={today.slice(0, 7)} />
        </Card>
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
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Ultime prenotazioni" className="xl:col-span-2" action={<Link href="/admin/prenotazioni" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-fg">Tutte <ArrowRight className="size-3" /></Link>}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {recent.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 pr-3">
                      <Link href={`/admin/prenotazioni/${b.id}`} className="font-semibold hover:underline">
                        {b.guestName}
                      </Link>
                      <span className="block text-xs text-fg-subtle">{b.reference}</span>
                    </td>
                    <td className="hidden py-3 pr-3 text-fg-muted sm:table-cell">{b.apartmentName}</td>
                    <td className="py-3 pr-3 whitespace-nowrap text-fg-muted">{formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)}</td>
                    <td className="py-3 pr-3"><StatusBadge status={b.status} /></td>
                    <td className="py-3 text-right font-semibold tabular-nums">{b.totalCents ? formatEuro(b.totalCents) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
    </>
  );
}
