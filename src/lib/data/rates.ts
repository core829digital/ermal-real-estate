import "server-only";
import { getDb } from "@/lib/db/client";
import type { PricedApartment, RateRule } from "@/lib/pricing";
import type { Apartment } from "./types";

export interface RateRuleRow extends RateRule {
  apartmentId: string | null;
  apartmentName: string | null;
  active: boolean;
  createdAt: string;
}

type Row = {
  id: string;
  name: string;
  apartment_id: string | null;
  apartment_name: string | null;
  start_date: string;
  end_date: string;
  kind: "percent" | "fixed";
  value: number;
  active: boolean;
  created_at: unknown;
};

const map = (r: Row): RateRuleRow => ({
  id: r.id,
  name: r.name,
  apartmentId: r.apartment_id,
  apartmentName: r.apartment_name,
  start: r.start_date,
  end: r.end_date,
  kind: r.kind,
  value: r.value,
  active: r.active,
  createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
});

/** Tutte le regole (backoffice). */
export async function listRateRules(): Promise<RateRuleRow[]> {
  const db = await getDb();
  const rows = await db.query<Row>(
    `SELECT r.id::text, r.name, r.apartment_id::text, a.name AS apartment_name, r.start_date::text, r.end_date::text,
            r.kind, r.value, r.active, r.created_at
       FROM rate_rules r LEFT JOIN apartments a ON a.id = r.apartment_id
      ORDER BY r.start_date, r.created_at`
  );
  return rows.map(map);
}

/**
 * Regole attive per un insieme di residenze, già in ordine di priorità:
 * prima quelle dedicate alla residenza, poi quelle generali; a parità, la più recente.
 */
async function activeRulesByApartment(ids: string[]): Promise<Map<string, RateRule[]>> {
  const out = new Map<string, RateRule[]>(ids.map((id) => [id, []]));
  if (ids.length === 0) return out;
  const db = await getDb();
  const rows = await db.query<Row>(
    `SELECT r.id::text, r.name, r.apartment_id::text, NULL AS apartment_name, r.start_date::text, r.end_date::text,
            r.kind, r.value, r.active, r.created_at
       FROM rate_rules r
      WHERE r.active AND (r.apartment_id IS NULL OR r.apartment_id = ANY($1::uuid[]))
      ORDER BY (r.apartment_id IS NULL), r.created_at DESC`,
    [ids]
  );
  for (const r of rows) {
    const rule: RateRule = { id: r.id, name: r.name, start: r.start_date, end: r.end_date, kind: r.kind, value: r.value };
    if (r.apartment_id) out.get(r.apartment_id)?.push(rule);
    else for (const id of ids) out.get(id)!.push(rule);
  }
  return out;
}

const priced = (a: Apartment, rules: RateRule[]): PricedApartment => ({
  base_price_cents: a.basePriceCents,
  high_season_price_cents: a.highSeasonPriceCents,
  cleaning_fee_cents: a.cleaningFeeCents,
  min_nights: a.minNights,
  guests: a.guests,
  rules,
});

/** Residenza pronta per il motore prezzi, con le tariffe speciali attive. */
export async function pricedApartment(a: Apartment): Promise<PricedApartment> {
  const rules = await activeRulesByApartment([a.id]);
  return priced(a, rules.get(a.id) ?? []);
}

/** Come pricedApartment, con una sola query per più residenze. */
export async function pricedApartments(list: Apartment[]): Promise<Map<string, PricedApartment>> {
  const rules = await activeRulesByApartment(list.map((a) => a.id));
  return new Map(list.map((a) => [a.id, priced(a, rules.get(a.id) ?? [])]));
}

export interface RateRuleInput {
  name: string;
  apartmentId: string | null;
  start: string;
  end: string;
  kind: "percent" | "fixed";
  value: number;
  active: boolean;
}

export async function createRateRule(r: RateRuleInput): Promise<string> {
  const db = await getDb();
  const [row] = await db.query<{ id: string }>(
    `INSERT INTO rate_rules (name, apartment_id, start_date, end_date, kind, value, active) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::text`,
    [r.name, r.apartmentId, r.start, r.end, r.kind, r.value, r.active]
  );
  return row!.id;
}

export async function setRateRuleActive(id: string, active: boolean) {
  const db = await getDb();
  await db.query(`UPDATE rate_rules SET active=$2 WHERE id=$1`, [id, active]);
}

export async function deleteRateRule(id: string) {
  const db = await getDb();
  await db.query(`DELETE FROM rate_rules WHERE id=$1`, [id]);
}
