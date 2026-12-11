import "server-only";
import { env } from "@/lib/env";
import { SCHEMA_PROBE, SCHEMA_STATEMENTS } from "./schema";

/**
 * Accesso al database con un'unica interfaccia SQL parametrizzata.
 *  - Produzione: Neon serverless (HTTP) tramite DATABASE_URL.
 *  - Demo/locale: PGlite (Postgres compilato in WASM, in memoria).
 * Tutte le query usano parametri posizionali ($1, $2…): nessuna concatenazione
 * di input utente nel testo SQL → SQL injection esclusa by design.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  kind: "neon" | "pglite";
}

type GlobalDb = { __cnDb?: Promise<Db> };
const g = globalThis as unknown as GlobalDb;

async function createNeon(url: string): Promise<Db> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return {
    kind: "neon",
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.query(text, params)) as T[];
    },
  };
}

async function createPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { btree_gist } = await import("@electric-sql/pglite/contrib/btree_gist");
  const pg = await PGlite.create({ extensions: { btree_gist } });
  return {
    kind: "pglite",
    async query<T>(text: string, params: unknown[] = []) {
      const res = await pg.query<T>(text, params);
      return res.rows;
    },
  };
}

async function init(): Promise<Db> {
  const db = env.databaseUrl ? await createNeon(env.databaseUrl) : await createPglite();
  // Schema idempotente: si applica al primo avvio e a ogni nuova versione (migrazione additiva).
  const [probe] = await db.query<{ ready: string | null }>(`SELECT to_regclass($1)::text AS ready`, [SCHEMA_PROBE]);
  if (!probe?.ready) {
    for (const stmt of SCHEMA_STATEMENTS) await db.query(stmt);
  }
  const [{ count }] = await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM apartments`);
  if (count === 0) {
    const { seed } = await import("./seed");
    await seed(db);
  }
  return db;
}

/** Restituisce il client pronto (schema + dati demo garantiti). */
export function getDb(): Promise<Db> {
  if (!g.__cnDb) {
    g.__cnDb = init().catch((err) => {
      g.__cnDb = undefined; // al prossimo tentativo si riprova
      throw err;
    });
  }
  return g.__cnDb;
}

/** Svuota e ripopola il database demo (solo backoffice, solo in demo). */
export async function resetDemoData(): Promise<void> {
  const db = await getDb();
  await db.query(
    `TRUNCATE rate_rules, housekeeping, booking_events, integration_events, email_outbox, newsletter_subscribers, contact_messages, notifications,
      security_events, webhook_events, payments, bookings, admin_sessions, admin_users, apartments RESTART IDENTITY CASCADE`
  );
  const { seed } = await import("./seed");
  await seed(db);
}

export const PG_EXCLUSION_VIOLATION = "23P01";
export const PG_UNIQUE_VIOLATION = "23505";
export function pgCode(err: unknown): string | undefined {
  if (err && typeof err === "object" && "code" in err) return String((err as { code: unknown }).code);
  return undefined;
}

/** Normalizza timestamp provenienti da driver diversi in ISO-8601. */
export function iso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return new Date(v).toISOString();
  return new Date(0).toISOString();
}
export function isoOrNull(v: unknown): string | null {
  return v == null ? null : iso(v);
}
