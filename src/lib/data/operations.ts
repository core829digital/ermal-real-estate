import "server-only";
import { getDb, iso } from "@/lib/db/client";
import { addDays, todayInRome } from "@/lib/dates";
import { getBooking, timeline } from "./bookings";
import type { Booking } from "./types";

/* ========================================================================== */
/* Cronologia della prenotazione                                               */
/* ========================================================================== */

export type BookingEventKind = "check_in" | "check_out" | "check_in_undo" | "check_out_undo" | "note" | "status" | "payment";

export async function logBookingEvent(bookingId: string, kind: BookingEventKind, detail: string | null, actor: string | null) {
  const db = await getDb();
  await db.query(`INSERT INTO booking_events (booking_id, kind, detail, actor) VALUES ($1,$2,$3,$4)`, [bookingId, kind, detail, actor]);
}

export interface TimelineItem {
  at: string;
  kind: string;
  title: string;
  detail: string | null;
  actor: string | null;
}

const EVENT_TITLE: Record<string, string> = {
  check_in: "Check-in registrato",
  check_out: "Check-out registrato",
  check_in_undo: "Check-in annullato",
  check_out_undo: "Check-out annullato",
  note: "Note interne aggiornate",
  status: "Stato aggiornato",
  payment: "Pagamento aggiornato",
};

/** Tutto ciò che è successo a una prenotazione, dal più recente. */
export async function bookingTimeline(b: Booking): Promise<TimelineItem[]> {
  const db = await getDb();
  const [events, payments, notes] = await Promise.all([
    db.query<{ kind: string; detail: string | null; actor: string | null; created_at: unknown }>(
      `SELECT kind, detail, actor, created_at FROM booking_events WHERE booking_id=$1`,
      [b.id]
    ),
    db.query<{ id: string; provider: string; amount_cents: number; status: string; updated_at: unknown }>(
      `SELECT id, provider, amount_cents, status, updated_at FROM payments WHERE booking_id=$1`,
      [b.id]
    ),
    db.query<{ title: string; body: string; created_at: unknown }>(`SELECT title, body, created_at FROM notifications WHERE booking_id=$1`, [b.id]),
  ]);
  const PAY: Record<string, string> = { open: "Pagamento avviato", complete: "Pagamento completato", expired: "Sessione di pagamento scaduta", failed: "Pagamento non riuscito", refunded: "Pagamento rimborsato" };
  const items: TimelineItem[] = [
    {
      at: b.createdAt,
      kind: "created",
      title: b.source === "block" ? "Date bloccate" : "Prenotazione creata",
      detail: b.source === "website" ? "Dal sito" : b.source === "core829" ? "Da CORE829" : "Dal backoffice",
      actor: null,
    },
    ...events.map((e) => ({ at: iso(e.created_at), kind: e.kind, title: EVENT_TITLE[e.kind] ?? e.kind, detail: e.detail, actor: e.actor })),
    ...payments.map((p) => ({
      at: iso(p.updated_at),
      kind: "payment",
      title: PAY[p.status] ?? "Pagamento",
      detail: `${p.provider === "stripe" ? "Stripe" : "Simulazione demo"} · ${(p.amount_cents / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}`,
      actor: null,
    })),
    ...notes.map((n) => ({ at: iso(n.created_at), kind: "notification", title: n.title, detail: n.body, actor: null })),
  ];
  return items.sort((x, y) => (x.at < y.at ? 1 : -1));
}

/* ========================================================================== */
/* Check-in / check-out                                                        */
/* ========================================================================== */

export type StayError = "not_found" | "not_confirmed" | "too_early" | "not_checked_in" | "already";

/** Registra il check-in: solo prenotazioni confermate, dal giorno di arrivo in poi. */
export async function registerCheckIn(id: string, actor: string): Promise<StayError | null> {
  const b = await getBooking(id);
  if (!b) return "not_found";
  if (b.status !== "confirmed") return "not_confirmed";
  if (b.checkedInAt) return "already";
  if (b.checkIn > todayInRome()) return "too_early";
  const db = await getDb();
  await db.query(`UPDATE bookings SET checked_in_at=now(), updated_at=now() WHERE id=$1 AND checked_in_at IS NULL`, [id]);
  await logBookingEvent(id, "check_in", null, actor);
  return null;
}

/** Registra il check-out e segna la residenza "da pulire". */
export async function registerCheckOut(id: string, actor: string): Promise<StayError | null> {
  const b = await getBooking(id);
  if (!b) return "not_found";
  if (!b.checkedInAt) return "not_checked_in";
  if (b.checkedOutAt) return "already";
  const db = await getDb();
  await db.query(`UPDATE bookings SET checked_out_at=now(), updated_at=now() WHERE id=$1 AND checked_out_at IS NULL`, [id]);
  await setHousekeeping(b.apartmentId, "dirty", "Sistema · dopo il check-out", `Partenza ${b.guestName}`);
  await logBookingEvent(id, "check_out", null, actor);
  return null;
}

export async function undoStay(id: string, what: "check_in" | "check_out", actor: string) {
  const db = await getDb();
  if (what === "check_out") await db.query(`UPDATE bookings SET checked_out_at=NULL, updated_at=now() WHERE id=$1`, [id]);
  else await db.query(`UPDATE bookings SET checked_in_at=NULL, checked_out_at=NULL, updated_at=now() WHERE id=$1`, [id]);
  await logBookingEvent(id, what === "check_out" ? "check_out_undo" : "check_in_undo", null, actor);
}

export async function setInternalNotes(id: string, notes: string | null, actor: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET internal_notes=$2, updated_at=now() WHERE id=$1`, [id, notes]);
  await logBookingEvent(id, "note", notes ? (notes.length > 120 ? `${notes.slice(0, 117)}…` : notes) : "Note rimosse", actor);
}

/* ========================================================================== */
/* Arrivi e partenze                                                           */
/* ========================================================================== */

export interface DayMovements {
  date: string;
  arrivals: Booking[];
  departures: Booking[];
  stays: Booking[]; // ospiti che pernottano (esclusi i blocchi)
}

/** Movimenti giorno per giorno (solo prenotazioni confermate). */
export async function movements(from: string, days: number): Promise<DayMovements[]> {
  const to = addDays(from, days);
  const list = (await timeline(addDays(from, -1), to)).filter((b) => b.status === "confirmed");
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    return {
      date,
      arrivals: list.filter((b) => b.checkIn === date),
      departures: list.filter((b) => b.checkOut === date),
      stays: list.filter((b) => b.checkIn <= date && b.checkOut > date),
    };
  });
}

/** Prenotazioni confermate in corso o in arrivo oggi senza check-in, e partenze di oggi senza check-out. */
export async function pendingStayActions(): Promise<{ toCheckIn: Booking[]; toCheckOut: Booking[] }> {
  const today = todayInRome();
  const list = (await timeline(addDays(today, -30), addDays(today, 1))).filter((b) => b.status === "confirmed");
  return {
    toCheckIn: list.filter((b) => b.checkIn <= today && b.checkOut > today && !b.checkedInAt),
    toCheckOut: list.filter((b) => b.checkOut <= today && b.checkedInAt && !b.checkedOutAt),
  };
}

/* ========================================================================== */
/* Pulizie                                                                     */
/* ========================================================================== */

export type HousekeepingStatus = "dirty" | "in_progress" | "clean" | "inspected";

export interface HousekeepingCard {
  apartmentId: string;
  apartmentName: string;
  status: HousekeepingStatus;
  note: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
  occupant: Booking | null; // ospite in casa stanotte
  departureToday: Booking | null;
  arrivalToday: Booking | null;
  nextArrival: Booking | null;
  /** Partenza e arrivo nello stesso giorno: la casa va rifatta entro il check-in. */
  sameDayTurnover: boolean;
}

export async function setHousekeeping(apartmentId: string, status: HousekeepingStatus, actor: string, note?: string | null) {
  const db = await getDb();
  await db.query(
    `INSERT INTO housekeeping (apartment_id, status, note, updated_by, updated_at) VALUES ($1,$2,$3,$4,now())
     ON CONFLICT (apartment_id) DO UPDATE SET status=EXCLUDED.status, note=EXCLUDED.note, updated_by=EXCLUDED.updated_by, updated_at=now()`,
    [apartmentId, status, note ?? null, actor]
  );
}

export async function housekeepingBoard(): Promise<HousekeepingCard[]> {
  const db = await getDb();
  const today = todayInRome();
  const [apts, list] = await Promise.all([
    db.query<{ id: string; name: string; status: HousekeepingStatus | null; note: string | null; updated_by: string | null; updated_at: unknown }>(
      `SELECT a.id::text, a.name, h.status, h.note, h.updated_by, h.updated_at
         FROM apartments a LEFT JOIN housekeeping h ON h.apartment_id = a.id
        WHERE a.active ORDER BY a.sort_order, a.name`
    ),
    timeline(addDays(today, -1), addDays(today, 60)),
  ]);
  const confirmed = list.filter((b) => b.status === "confirmed");
  return apts.map((a) => {
    const mine = confirmed.filter((b) => b.apartmentId === a.id);
    const departureToday = mine.find((b) => b.checkOut === today) ?? null;
    const arrivalToday = mine.find((b) => b.checkIn === today) ?? null;
    return {
      apartmentId: a.id,
      apartmentName: a.name,
      status: a.status ?? "inspected",
      note: a.note,
      updatedBy: a.updated_by,
      updatedAt: a.updated_at ? iso(a.updated_at) : null,
      occupant: mine.find((b) => b.checkIn <= today && b.checkOut > today && b.checkIn !== today) ?? null,
      departureToday,
      arrivalToday,
      nextArrival: mine.filter((b) => b.checkIn >= today).sort((x, y) => (x.checkIn < y.checkIn ? -1 : 1))[0] ?? null,
      sameDayTurnover: Boolean(departureToday && arrivalToday),
    };
  });
}

/* ========================================================================== */
/* Ospiti                                                                      */
/* ========================================================================== */

export interface GuestSummary {
  key: string; // md5 dell'email normalizzata: niente email negli URL
  name: string;
  email: string;
  phone: string | null;
  stays: number;
  nights: number;
  spentCents: number;
  firstStay: string;
  lastStay: string;
  nextStay: string | null;
  newsletter: "confirmed" | "pending" | "unsubscribed" | null;
}

type GuestRow = {
  key: string;
  name: string;
  email: string;
  phone: string | null;
  stays: number;
  nights: number;
  spent: number;
  first_stay: string;
  last_stay: string;
  next_stay: string | null;
  newsletter: GuestSummary["newsletter"];
};

const GUESTS_SQL = `
  WITH g AS (
    SELECT md5(lower(b.guest_email)) AS key, lower(b.guest_email) AS email,
           (array_agg(b.guest_name ORDER BY b.created_at DESC))[1] AS name,
           (array_agg(b.guest_phone ORDER BY b.created_at DESC) FILTER (WHERE b.guest_phone IS NOT NULL))[1] AS phone,
           count(*)::int AS stays, coalesce(sum(b.nights),0)::int AS nights,
           coalesce(sum(b.total_cents) FILTER (WHERE b.payment_status IN ('paid','offline')),0)::int AS spent,
           min(b.check_in)::text AS first_stay,
           max(b.check_in) FILTER (WHERE b.check_in <= $1::date)::text AS last_stay,
           min(b.check_in) FILTER (WHERE b.check_in > $1::date)::text AS next_stay
      FROM bookings b
     WHERE b.status = 'confirmed' AND b.guest_email LIKE '%@%'
     GROUP BY lower(b.guest_email)
  )
  SELECT g.key, g.name, g.email, g.phone, g.stays, g.nights, g.spent, g.first_stay, coalesce(g.last_stay, g.first_stay) AS last_stay,
         g.next_stay, n.status AS newsletter
    FROM g LEFT JOIN newsletter_subscribers n ON lower(n.email) = g.email`;

const mapGuest = (r: GuestRow): GuestSummary => ({
  key: r.key,
  name: r.name,
  email: r.email,
  phone: r.phone,
  stays: r.stays,
  nights: r.nights,
  spentCents: r.spent,
  firstStay: r.first_stay,
  lastStay: r.last_stay,
  nextStay: r.next_stay,
  newsletter: r.newsletter,
});

export async function listGuests(opts: { q?: string; sort?: "recent" | "spent" | "stays"; limit?: number } = {}): Promise<GuestSummary[]> {
  const db = await getDb();
  const params: unknown[] = [todayInRome()];
  let where = "";
  if (opts.q) {
    params.push(`%${opts.q.replace(/[%_\\]/g, "\\$&")}%`);
    where = `WHERE g.name ILIKE $2 OR g.email ILIKE $2`;
  }
  const order = opts.sort === "spent" ? "g.spent DESC" : opts.sort === "stays" ? "g.stays DESC, g.spent DESC" : "coalesce(g.next_stay, g.last_stay) DESC";
  params.push(Math.min(opts.limit ?? 500, 10_000));
  const rows = await db.query<GuestRow>(`${GUESTS_SQL} ${where} ORDER BY ${order} LIMIT $${params.length}`, params);
  return rows.map(mapGuest);
}

export async function getGuest(key: string): Promise<{ guest: GuestSummary; bookings: Booking[] } | null> {
  if (!/^[0-9a-f]{32}$/.test(key)) return null;
  const db = await getDb();
  const [row] = await db.query<GuestRow>(`${GUESTS_SQL} WHERE g.key = $2`, [todayInRome(), key]);
  if (!row) return null;
  const ids = await db.query<{ id: string }>(`SELECT id::text FROM bookings WHERE md5(lower(guest_email)) = $1 ORDER BY check_in DESC`, [key]);
  const bookings = (await Promise.all(ids.map((r) => getBooking(r.id)))).filter((b): b is Booking => Boolean(b));
  return { guest: mapGuest(row), bookings };
}

/* ========================================================================== */
/* Report                                                                      */
/* ========================================================================== */

export interface ReportRow {
  key: string;
  label: string;
  nightsSold: number;
  capacityNights: number;
  revenueCents: number;
  bookings: number;
}
export interface Report {
  year: number;
  months: ReportRow[];
  apartments: ReportRow[];
  sources: { source: string; bookings: number; revenueCents: number }[];
  avgStayNights: number;
  avgLeadDays: number;
  cancellations: number;
}

/**
 * Indicatori alberghieri per anno: le notti si attribuiscono al giorno in cui
 * si dorme (una prenotazione a cavallo di due mesi conta in entrambi), i ricavi
 * di camera sono ripartiti per notte. Esclusi blocchi, annullate e scadute.
 */
export async function yearReport(year: number): Promise<Report> {
  const db = await getDb();
  const from = `${year}-01-01`;
  const to = `${year + 1}-01-01`;
  const NIGHTS = `
    WITH n AS (
      SELECT b.id, b.apartment_id, b.source, d::date AS night,
             (b.accommodation_cents::numeric / b.nights) AS night_cents
        FROM bookings b, generate_series(b.check_in, b.check_out - 1, interval '1 day') d
       WHERE b.status = 'confirmed' AND b.check_out > $1::date AND b.check_in < $2::date
    )`;
  const [months, apartments, sources, [stats], capacity] = await Promise.all([
    db.query<{ k: string; nights: number; revenue: number; bookings: number }>(
      `${NIGHTS} SELECT to_char(night, 'YYYY-MM') AS k, count(*)::int AS nights, round(sum(night_cents))::int AS revenue, count(DISTINCT id)::int AS bookings
         FROM n WHERE night >= $1::date AND night < $2::date GROUP BY 1`,
      [from, to]
    ),
    db.query<{ k: string; label: string; nights: number; revenue: number; bookings: number }>(
      `${NIGHTS} SELECT a.id::text AS k, a.name AS label, count(n.night)::int AS nights, coalesce(round(sum(n.night_cents)),0)::int AS revenue,
              count(DISTINCT n.id)::int AS bookings
         FROM apartments a LEFT JOIN n ON n.apartment_id = a.id AND n.night >= $1::date AND n.night < $2::date
        WHERE a.active GROUP BY a.id, a.name, a.sort_order ORDER BY a.sort_order`,
      [from, to]
    ),
    db.query<{ source: string; bookings: number; revenue: number }>(
      `SELECT source, count(*)::int AS bookings, coalesce(sum(total_cents),0)::int AS revenue FROM bookings
        WHERE status='confirmed' AND check_in >= $1::date AND check_in < $2::date GROUP BY source ORDER BY 3 DESC`,
      [from, to]
    ),
    db.query<{ avg_stay: number | null; avg_lead: number | null; cancelled: number }>(
      `SELECT avg(nights) FILTER (WHERE status='confirmed')::float AS avg_stay,
              avg(check_in - (created_at AT TIME ZONE 'Europe/Rome')::date) FILTER (WHERE status='confirmed')::float AS avg_lead,
              count(*) FILTER (WHERE status='cancelled')::int AS cancelled
         FROM bookings WHERE check_in >= $1::date AND check_in < $2::date AND source <> 'block'`,
      [from, to]
    ),
    db.query<{ k: string; days: number; apts: number }>(
      `SELECT to_char(d, 'YYYY-MM') AS k, count(*)::int AS days, (SELECT count(*) FROM apartments WHERE active)::int AS apts
         FROM generate_series($1::date, $2::date - 1, interval '1 day') d GROUP BY 1 ORDER BY 1`,
      [from, to]
    ),
  ]);
  const MONTHS = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
  const daysInYear = capacity.reduce((s, c) => s + c.days, 0);
  return {
    year,
    months: capacity.map((c, i) => {
      const m = months.find((x) => x.k === c.k);
      return { key: c.k, label: MONTHS[i]!, nightsSold: m?.nights ?? 0, capacityNights: c.days * c.apts, revenueCents: m?.revenue ?? 0, bookings: m?.bookings ?? 0 };
    }),
    apartments: apartments.map((a) => ({ key: a.k, label: a.label, nightsSold: a.nights, capacityNights: daysInYear, revenueCents: a.revenue, bookings: a.bookings })),
    sources: sources.map((s) => ({ source: s.source, bookings: s.bookings, revenueCents: s.revenue })),
    avgStayNights: stats?.avg_stay ?? 0,
    avgLeadDays: stats?.avg_lead ?? 0,
    cancellations: stats?.cancelled ?? 0,
  };
}

/** Indicatori derivati: occupazione, ADR (prezzo medio a notte venduta), RevPAR (ricavo per notte disponibile). */
export const kpi = (r: Pick<ReportRow, "nightsSold" | "capacityNights" | "revenueCents">) => ({
  occupancy: r.capacityNights ? r.nightsSold / r.capacityNights : 0,
  adrCents: r.nightsSold ? Math.round(r.revenueCents / r.nightsSold) : 0,
  revparCents: r.capacityNights ? Math.round(r.revenueCents / r.capacityNights) : 0,
});

/** Messaggi dal modulo contatti non ancora gestiti. */
export async function openMessagesCount(): Promise<number> {
  const db = await getDb();
  const [r] = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM contact_messages WHERE NOT handled`);
  return r?.n ?? 0;
}
