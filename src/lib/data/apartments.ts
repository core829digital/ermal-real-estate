import "server-only";
import { getDb } from "@/lib/db/client";
import type { ApartmentUpdate } from "@/lib/validation";
import type { Apartment, BusyRange, Photo } from "./types";

type Row = {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  guests: number;
  bedrooms: number;
  bathrooms: number;
  size_sqm: number;
  base_price_cents: number;
  high_season_price_cents: number;
  cleaning_fee_cents: number;
  min_nights: number;
  amenities: string[];
  highlights: string[];
  photos: Photo[];
  sort_order: number;
  active: boolean;
};

const COLS = `id::text, slug, name, category, tagline, description, guests, bedrooms, bathrooms, size_sqm,
  base_price_cents, high_season_price_cents, cleaning_fee_cents, min_nights, amenities, highlights, photos, sort_order, active`;

export function mapApartment(r: Row): Apartment {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    tagline: r.tagline,
    description: r.description,
    guests: r.guests,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    sizeSqm: r.size_sqm,
    basePriceCents: r.base_price_cents,
    highSeasonPriceCents: r.high_season_price_cents,
    cleaningFeeCents: r.cleaning_fee_cents,
    minNights: r.min_nights,
    amenities: Array.isArray(r.amenities) ? r.amenities : [],
    highlights: Array.isArray(r.highlights) ? r.highlights : [],
    photos: Array.isArray(r.photos) ? r.photos : [],
    sortOrder: r.sort_order,
    active: r.active,
  };
}

/** Converte nel formato richiesto dal motore prezzi. */
export const toPriced = (a: Apartment) => ({
  base_price_cents: a.basePriceCents,
  high_season_price_cents: a.highSeasonPriceCents,
  cleaning_fee_cents: a.cleaningFeeCents,
  min_nights: a.minNights,
  guests: a.guests,
});

export async function listApartments({ includeInactive = false } = {}): Promise<Apartment[]> {
  const db = await getDb();
  const rows = await db.query<Row>(
    `SELECT ${COLS} FROM apartments ${includeInactive ? "" : "WHERE active"} ORDER BY sort_order, name`
  );
  return rows.map(mapApartment);
}

export async function getApartmentBySlug(slug: string, { includeInactive = false } = {}): Promise<Apartment | null> {
  const db = await getDb();
  const [row] = await db.query<Row>(
    `SELECT ${COLS} FROM apartments WHERE slug = $1 ${includeInactive ? "" : "AND active"}`,
    [slug]
  );
  return row ? mapApartment(row) : null;
}

export async function getApartmentById(id: string): Promise<Apartment | null> {
  const db = await getDb();
  const [row] = await db.query<Row>(`SELECT ${COLS} FROM apartments WHERE id = $1`, [id]);
  return row ? mapApartment(row) : null;
}

export async function updateApartment(id: string, u: ApartmentUpdate): Promise<void> {
  const db = await getDb();
  await db.query(
    `UPDATE apartments SET name=$2, tagline=$3, description=$4, category=$5, guests=$6, bedrooms=$7, bathrooms=$8,
      size_sqm=$9, base_price_cents=$10, high_season_price_cents=$11, cleaning_fee_cents=$12, min_nights=$13,
      active=$14, amenities=$15::jsonb, photos=$16::jsonb, updated_at=now()
     WHERE id=$1`,
    [
      id,
      u.name,
      u.tagline,
      u.description,
      u.category,
      u.guests,
      u.bedrooms,
      u.bathrooms,
      u.sizeSqm,
      u.basePriceCents,
      u.highSeasonPriceCents,
      u.cleaningFeeCents,
      u.minNights,
      u.active,
      JSON.stringify(u.amenities),
      JSON.stringify(u.photos),
    ]
  );
}

/**
 * Periodi occupati per un appartamento (prenotazioni confermate, in attesa
 * di pagamento non scadute, blocchi del proprietario). Solo date: nessun
 * dato personale esce verso il pubblico.
 */
export async function busyRanges(apartmentId: string, from: string, to: string): Promise<BusyRange[]> {
  const db = await getDb();
  const rows = await db.query<{ check_in: string; check_out: string }>(
    `SELECT check_in::text, check_out::text FROM bookings
      WHERE apartment_id = $1
        AND check_out > $2::date AND check_in < $3::date
        AND (status IN ('confirmed','blocked') OR (status = 'pending' AND expires_at > now()))
      ORDER BY check_in`,
    [apartmentId, from, to]
  );
  return rows.map((r) => ({ checkIn: r.check_in, checkOut: r.check_out }));
}
