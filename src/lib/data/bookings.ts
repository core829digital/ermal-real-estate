import "server-only";
import { getDb, iso, isoOrNull, pgCode, PG_EXCLUSION_VIOLATION, PG_UNIQUE_VIOLATION } from "@/lib/db/client";
import { addDays, diffDays, todayInRome } from "@/lib/dates";
import { bookingReference, decryptSecret, encryptSecret, randomToken, sha256Hex } from "@/lib/security/crypto";
import { MAX_ADVANCE_DAYS, PENDING_HOLD_MINUTES } from "@/lib/site";
import type { Quote } from "@/lib/pricing";
import type { Apartment, Booking, BookingStatus, PaymentStatus } from "./types";

export type BookingErrorCode = "unavailable" | "min_nights" | "capacity" | "past" | "too_far" | "too_long" | "not_found" | "not_allowed";

export class BookingError extends Error {
  constructor(public code: BookingErrorCode, message: string) {
    super(message);
  }
}

type Row = {
  id: string;
  reference: string;
  apartment_id: string;
  apartment_name: string;
  apartment_slug: string;
  check_in: string;
  check_out: string;
  guests: number;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  notes: string | null;
  status: BookingStatus;
  source: Booking["source"];
  payment_status: PaymentStatus;
  nights: number;
  accommodation_cents: number;
  cleaning_cents: number;
  total_cents: number;
  currency: string;
  checkout_session_id: string | null;
  expires_at: unknown;
  seen_by_admin: boolean;
  created_at: unknown;
  checked_in_at: unknown;
  checked_out_at: unknown;
  internal_notes: string | null;
};

const SELECT = `SELECT b.id::text, b.reference, b.apartment_id::text, a.name AS apartment_name, a.slug AS apartment_slug,
  b.check_in::text, b.check_out::text, b.guests, b.guest_name, b.guest_email, b.guest_phone, b.notes, b.status, b.source,
  b.payment_status, b.nights, b.accommodation_cents, b.cleaning_cents, b.total_cents, b.currency, b.checkout_session_id,
  b.expires_at, b.seen_by_admin, b.created_at, b.checked_in_at, b.checked_out_at, b.internal_notes
  FROM bookings b JOIN apartments a ON a.id = b.apartment_id`;

const map = (r: Row): Booking => ({
  id: r.id,
  reference: r.reference,
  apartmentId: r.apartment_id,
  apartmentName: r.apartment_name,
  apartmentSlug: r.apartment_slug,
  checkIn: r.check_in,
  checkOut: r.check_out,
  guests: r.guests,
  guestName: r.guest_name,
  guestEmail: r.guest_email,
  guestPhone: r.guest_phone,
  notes: r.notes,
  status: r.status,
  source: r.source,
  paymentStatus: r.payment_status,
  nights: r.nights,
  accommodationCents: r.accommodation_cents,
  cleaningCents: r.cleaning_cents,
  totalCents: r.total_cents,
  currency: r.currency,
  checkoutSessionId: r.checkout_session_id,
  expiresAt: isoOrNull(r.expires_at),
  seenByAdmin: r.seen_by_admin,
  createdAt: iso(r.created_at),
  checkedInAt: isoOrNull(r.checked_in_at),
  checkedOutAt: isoOrNull(r.checked_out_at),
  internalNotes: r.internal_notes,
});

/** Regole di business di un soggiorno (verificate lato server). */
export function validateStay(a: Apartment, checkIn: string, checkOut: string, guests: number, { allowPast = false } = {}) {
  const today = todayInRome();
  const nights = diffDays(checkIn, checkOut);
  if (nights < 1) throw new BookingError("min_nights", "La data di partenza deve essere successiva all’arrivo.");
  if (!allowPast && checkIn < today) throw new BookingError("past", "La data di arrivo è nel passato.");
  if (checkIn > addDays(today, MAX_ADVANCE_DAYS)) throw new BookingError("too_far", "Le prenotazioni sono aperte per i prossimi 18 mesi.");
  if (nights > 60) throw new BookingError("too_long", "Per soggiorni oltre 60 notti contattaci direttamente.");
  if (!allowPast && nights < a.minNights) throw new BookingError("min_nights", `Soggiorno minimo: ${a.minNights} notti.`);
  if (guests > a.guests) throw new BookingError("capacity", `Questa residenza ospita al massimo ${a.guests} persone.`);
}

/** Libera le date delle prenotazioni non pagate entro il tempo di blocco. */
export async function expireStaleHolds(): Promise<number> {
  const db = await getDb();
  const rows = await db.query<{ id: string }>(
    `UPDATE bookings SET status='expired', updated_at=now()
      WHERE status='pending' AND expires_at <= now() RETURNING id::text`
  );
  if (rows.length) {
    await db.query(`UPDATE payments SET status='expired', updated_at=now() WHERE status='open' AND booking_id = ANY($1::uuid[])`, [
      rows.map((r) => r.id),
    ]);
  }
  return rows.length;
}

export async function createPendingBooking(input: {
  apartment: Apartment;
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  email: string;
  phone?: string;
  notes?: string;
  quote: Quote;
}): Promise<{ booking: Booking; manageToken: string }> {
  const db = await getDb();
  await expireStaleHolds();
  const manageToken = randomToken(32);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const [row] = await db.query<{ id: string }>(
        `INSERT INTO bookings (reference, apartment_id, check_in, check_out, guests, guest_name, guest_email, guest_phone, notes,
           status, source, payment_status, nights, accommodation_cents, cleaning_cents, total_cents, manage_token_hash, manage_token_enc, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending','website','unpaid',$10,$11,$12,$13,$14,$16, now() + ($15 || ' minutes')::interval)
         RETURNING id::text`,
        [
          bookingReference(),
          input.apartment.id,
          input.checkIn,
          input.checkOut,
          input.guests,
          input.name,
          input.email,
          input.phone ?? null,
          input.notes ?? null,
          input.quote.nights,
          input.quote.accommodationCents,
          input.quote.cleaningCents,
          input.quote.totalCents,
          sha256Hex(manageToken),
          String(PENDING_HOLD_MINUTES),
          encryptSecret(manageToken),
        ]
      );
      const booking = await getBooking(row!.id);
      return { booking: booking!, manageToken };
    } catch (err) {
      const code = pgCode(err);
      if (code === PG_EXCLUSION_VIOLATION) {
        throw new BookingError("unavailable", "Le date scelte sono appena state prenotate. Scegli un altro periodo.");
      }
      if (code === PG_UNIQUE_VIOLATION) continue; // collisione del riferimento: si rigenera
      throw err;
    }
  }
  throw new Error("Impossibile generare un riferimento univoco");
}

export async function attachCheckoutSession(bookingId: string, sessionId: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET checkout_session_id=$2, updated_at=now() WHERE id=$1`, [bookingId, sessionId]);
}

export type ConfirmResult = "confirmed" | "already_confirmed" | "conflict_refund_needed" | "not_found";

/**
 * Conferma dopo pagamento verificato. Se il blocco era scaduto e nel frattempo
 * le date sono state prese, il vincolo di esclusione lo impedisce: si segnala
 * un rimborso necessario invece di creare un overbooking.
 */
export async function confirmPaidBooking(bookingId: string, paymentIntentId: string | null): Promise<ConfirmResult> {
  const db = await getDb();
  const [current] = await db.query<{ status: BookingStatus; payment_status: PaymentStatus }>(
    `SELECT status, payment_status FROM bookings WHERE id=$1`,
    [bookingId]
  );
  if (!current) return "not_found";
  if (current.status === "confirmed" && current.payment_status === "paid") return "already_confirmed";
  try {
    await db.query(
      `UPDATE bookings SET status='confirmed', payment_status='paid', payment_intent_id=$2, expires_at=NULL, updated_at=now()
        WHERE id=$1 AND status IN ('pending','expired')`,
      [bookingId, paymentIntentId]
    );
    return "confirmed";
  } catch (err) {
    if (pgCode(err) === PG_EXCLUSION_VIOLATION) {
      await db.query(`UPDATE bookings SET payment_status='paid', payment_intent_id=$2, updated_at=now() WHERE id=$1`, [bookingId, paymentIntentId]);
      return "conflict_refund_needed";
    }
    throw err;
  }
}

export async function markPaymentFailed(bookingId: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET payment_status='failed', updated_at=now() WHERE id=$1 AND payment_status <> 'paid'`, [bookingId]);
}

export async function expireBooking(bookingId: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET status='expired', updated_at=now() WHERE id=$1 AND status='pending'`, [bookingId]);
}

export async function getBooking(id: string): Promise<Booking | null> {
  const db = await getDb();
  const [row] = await db.query<Row>(`${SELECT} WHERE b.id = $1`, [id]);
  return row ? map(row) : null;
}

export async function getBookingByManageToken(token: string): Promise<Booking | null> {
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(token)) return null;
  const db = await getDb();
  const [row] = await db.query<Row>(`${SELECT} WHERE b.manage_token_hash = $1`, [sha256Hex(token)]);
  return row ? map(row) : null;
}

export async function getBookingByCheckoutSession(sessionId: string): Promise<Booking | null> {
  const db = await getDb();
  const [row] = await db.query<Row>(`${SELECT} WHERE b.checkout_session_id = $1`, [sessionId]);
  return row ? map(row) : null;
}

export const FREE_CANCELLATION_DAYS = 14;

export function canGuestCancel(b: Booking): boolean {
  if (!["confirmed", "pending"].includes(b.status)) return false;
  return diffDays(todayInRome(), b.checkIn) >= FREE_CANCELLATION_DAYS;
}

export async function cancelBooking(id: string, { refunded }: { refunded: boolean }) {
  const db = await getDb();
  await db.query(
    `UPDATE bookings SET status='cancelled', payment_status = CASE WHEN $2 AND payment_status='paid' THEN 'refunded' ELSE payment_status END,
      updated_at=now() WHERE id=$1 AND status IN ('pending','confirmed','blocked')`,
    [id, refunded]
  );
}

// ---------------------------------------------------------------------------
// Backoffice
// ---------------------------------------------------------------------------
export async function listBookings(f: { status?: string; q?: string; from?: string; to?: string; limit?: number; order?: "checkIn" | "created" } = {}): Promise<Booking[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.status && ["pending", "confirmed", "cancelled", "expired", "blocked"].includes(f.status)) {
    params.push(f.status);
    where.push(`b.status = $${params.length}`);
  }
  if (f.q) {
    params.push(`%${f.q.replace(/[%_\\]/g, "\\$&")}%`);
    where.push(`(b.guest_name ILIKE $${params.length} OR b.guest_email ILIKE $${params.length} OR b.reference ILIKE $${params.length})`);
  }
  if (f.from) {
    params.push(f.from);
    where.push(`b.check_out > $${params.length}::date`);
  }
  if (f.to) {
    params.push(f.to);
    where.push(`b.check_in < $${params.length}::date`);
  }
  params.push(Math.min(f.limit ?? 200, 10_000));
  const rows = await db.query<Row>(
    `${SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY ${f.order === "created" ? "b.created_at" : "b.check_in"} DESC LIMIT $${params.length}`,
    params
  );
  return rows.map(map);
}

/** Prenotazioni attive che toccano l'intervallo (planning del backoffice). */
export async function timeline(from: string, to: string): Promise<Booking[]> {
  const db = await getDb();
  const rows = await db.query<Row>(
    `${SELECT} WHERE b.check_out > $1::date AND b.check_in < $2::date
       AND (b.status IN ('confirmed','blocked') OR (b.status='pending' AND b.expires_at > now()))
     ORDER BY b.check_in`,
    [from, to]
  );
  return rows.map(map);
}

export async function markSeen(id: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET seen_by_admin = true WHERE id = $1`, [id]);
}

export async function adminCreateBooking(input: {
  apartment: Apartment;
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  kind: "booking" | "block";
  paymentStatus: PaymentStatus;
  quote: Quote;
  /** Origine: backoffice (default) oppure piattaforma CORE829. */
  source?: "manual" | "block" | "core829";
}): Promise<Booking> {
  const db = await getDb();
  await expireStaleHolds();
  const isBlock = input.kind === "block";
  try {
    const [row] = await db.query<{ id: string }>(
      `INSERT INTO bookings (reference, apartment_id, check_in, check_out, guests, guest_name, guest_email, guest_phone, notes,
         status, source, payment_status, nights, accommodation_cents, cleaning_cents, total_cents, seen_by_admin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,true) RETURNING id::text`,
      [
        bookingReference(),
        input.apartment.id,
        input.checkIn,
        input.checkOut,
        input.guests,
        input.name,
        input.email ?? "—",
        input.phone ?? null,
        input.notes ?? null,
        isBlock ? "blocked" : "confirmed",
        input.source ?? (isBlock ? "block" : "manual"),
        isBlock ? "offline" : input.paymentStatus,
        input.quote.nights,
        isBlock ? 0 : input.quote.accommodationCents,
        isBlock ? 0 : input.quote.cleaningCents,
        isBlock ? 0 : input.quote.totalCents,
      ]
    );
    return (await getBooking(row!.id))!;
  } catch (err) {
    if (pgCode(err) === PG_EXCLUSION_VIOLATION) {
      throw new BookingError("unavailable", "Le date si sovrappongono a una prenotazione esistente.");
    }
    throw err;
  }
}

export async function adminUpdateBooking(id: string, action: "confirm" | "cancel" | "mark_paid" | "mark_unpaid") {
  const db = await getDb();
  try {
    if (action === "confirm")
      await db.query(`UPDATE bookings SET status='confirmed', expires_at=NULL, updated_at=now() WHERE id=$1 AND status IN ('pending','expired')`, [id]);
    if (action === "cancel") await cancelBooking(id, { refunded: false });
    if (action === "mark_paid") await db.query(`UPDATE bookings SET payment_status='paid', updated_at=now() WHERE id=$1`, [id]);
    if (action === "mark_unpaid") await db.query(`UPDATE bookings SET payment_status='unpaid', updated_at=now() WHERE id=$1`, [id]);
  } catch (err) {
    if (pgCode(err) === PG_EXCLUSION_VIOLATION) throw new BookingError("unavailable", "Le date non sono più libere: impossibile confermare.");
    throw err;
  }
}

export interface DashboardStats {
  arrivalsNext7: Booking[];
  departuresNext7: number;
  inHouse: number;
  pending: number;
  unseen: number;
  revenueMonthCents: number;
  revenueYearCents: number;
  occupancyMonth: number; // 0..1
  bookingsMonth: number;
  revenueByMonth: { month: string; cents: number }[];
}

export async function dashboardStats(): Promise<DashboardStats> {
  const db = await getDb();
  const today = todayInRome();
  const monthStart = `${today.slice(0, 7)}-01`;
  const nextMonth = addDays(monthStart, 32).slice(0, 7) + "-01";
  const in7 = addDays(today, 7);
  const yearStart = `${today.slice(0, 4)}-01-01`;

  const [arrivals, [agg], [occ], series] = await Promise.all([
    db.query<Row>(`${SELECT} WHERE b.status='confirmed' AND b.check_in >= $1::date AND b.check_in < $2::date ORDER BY b.check_in`, [today, in7]),
    db.query<{
      departures: number;
      in_house: number;
      pending: number;
      unseen: number;
      rev_month: number;
      rev_year: number;
      bookings_month: number;
    }>(
      `SELECT
        count(*) FILTER (WHERE status='confirmed' AND check_out >= $1::date AND check_out < $2::date)::int AS departures,
        count(*) FILTER (WHERE status='confirmed' AND check_in <= $1::date AND check_out > $1::date)::int AS in_house,
        count(*) FILTER (WHERE status='pending' AND expires_at > now())::int AS pending,
        count(*) FILTER (WHERE NOT seen_by_admin AND status IN ('confirmed','pending'))::int AS unseen,
        coalesce(sum(total_cents) FILTER (WHERE payment_status='paid' AND status='confirmed' AND check_in >= $3::date AND check_in < $4::date),0)::int AS rev_month,
        coalesce(sum(total_cents) FILTER (WHERE payment_status='paid' AND status='confirmed' AND check_in >= $5::date),0)::int AS rev_year,
        count(*) FILTER (WHERE status='confirmed' AND check_in >= $3::date AND check_in < $4::date)::int AS bookings_month
       FROM bookings`,
      [today, in7, monthStart, nextMonth, yearStart]
    ),
    db.query<{ booked: number; capacity: number }>(
      `WITH days AS (SELECT generate_series($1::date, ($2::date - 1), interval '1 day')::date AS d),
            apts AS (SELECT id FROM apartments WHERE active)
       SELECT
         (SELECT count(*) FROM days d JOIN bookings b ON b.status IN ('confirmed','blocked') AND d.d >= b.check_in AND d.d < b.check_out
            JOIN apts a ON a.id = b.apartment_id)::int AS booked,
         ((SELECT count(*) FROM days) * (SELECT count(*) FROM apts))::int AS capacity`,
      [monthStart, nextMonth]
    ),
    db.query<{ month: string; cents: number }>(
      `SELECT to_char(date_trunc('month', check_in), 'YYYY-MM') AS month, coalesce(sum(total_cents),0)::int AS cents
         FROM bookings WHERE status='confirmed' AND payment_status IN ('paid','offline')
           AND check_in >= (date_trunc('month', $1::date) - interval '5 months') AND check_in < (date_trunc('month', $1::date) + interval '7 months')
         GROUP BY 1 ORDER BY 1`,
      [today]
    ),
  ]);

  return {
    arrivalsNext7: arrivals.map(map),
    departuresNext7: agg?.departures ?? 0,
    inHouse: agg?.in_house ?? 0,
    pending: agg?.pending ?? 0,
    unseen: agg?.unseen ?? 0,
    revenueMonthCents: agg?.rev_month ?? 0,
    revenueYearCents: agg?.rev_year ?? 0,
    bookingsMonth: agg?.bookings_month ?? 0,
    occupancyMonth: occ && occ.capacity > 0 ? occ.booked / occ.capacity : 0,
    revenueByMonth: series,
  };
}

/** Dati riservati per pagamenti/email (mai esposti al client). */
export async function bookingSecrets(id: string): Promise<{ manageToken: string | null; paymentIntentId: string | null }> {
  const db = await getDb();
  const [r] = await db.query<{ manage_token_enc: string | null; payment_intent_id: string | null }>(
    `SELECT manage_token_enc, payment_intent_id FROM bookings WHERE id=$1`,
    [id]
  );
  return { manageToken: decryptSecret(r?.manage_token_enc ?? null), paymentIntentId: r?.payment_intent_id ?? null };
}

export async function markRefunded(id: string) {
  const db = await getDb();
  await db.query(`UPDATE bookings SET payment_status='refunded', updated_at=now() WHERE id=$1`, [id]);
}
