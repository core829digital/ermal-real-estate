import "server-only";
import { env } from "@/lib/env";
import { addDays, diffDays, todayInRome } from "@/lib/dates";
import { computeQuote } from "@/lib/pricing";
import { encryptSecret, hashPassword, randomToken, sha256Hex, signEventHeader } from "@/lib/security/crypto";
import type { Db } from "./client";
import { SEED_APARTMENTS, SEED_GUESTS } from "./seed-content";

/** PRNG deterministico: la demo è identica a ogni avvio. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function seed(db: Db): Promise<void> {
  const rnd = mulberry32(829);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)]!;
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const ref = () => "CN-" + Array.from({ length: 6 }, () => REF_ALPHABET[Math.floor(rnd() * REF_ALPHABET.length)]).join("");

  // --- residenze -----------------------------------------------------------
  const ids: Record<string, string> = {};
  for (const [i, a] of SEED_APARTMENTS.entries()) {
    const [row] = await db.query<{ id: string }>(
      `INSERT INTO apartments (slug, name, category, tagline, description, guests, bedrooms, bathrooms, size_sqm,
         base_price_cents, high_season_price_cents, cleaning_fee_cents, min_nights, amenities, highlights, photos, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16::jsonb,$17)
       ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug RETURNING id::text`,
      [
        a.slug,
        a.name,
        a.category,
        a.tagline,
        a.description,
        a.guests,
        a.bedrooms,
        a.bathrooms,
        a.sizeSqm,
        a.base,
        a.high,
        a.cleaning,
        a.minNights,
        JSON.stringify(a.amenities),
        JSON.stringify(a.highlights),
        JSON.stringify(a.photos),
        i,
      ]
    );
    ids[a.slug] = row!.id;
  }

  // --- amministratore demo ------------------------------------------------
  await db.query(
    `INSERT INTO admin_users (email, name, password_hash, role) VALUES ($1,$2,$3,'owner') ON CONFLICT (email) DO NOTHING`,
    [env.admin.email, "Proprietà Costanorama", await hashPassword(env.admin.password)]
  );

  // --- prenotazioni realistiche attorno a oggi -----------------------------
  const today = todayInRome();
  const sources = ["website", "website", "website", "website", "website", "website", "manual", "manual", "core829"] as const;
  const recent: { id: string; name: string; apt: string; ci: string; co: string; total: number }[] = [];
  let guestIdx = 0;

  for (const a of SEED_APARTMENTS) {
    let cursor = addDays(today, -int(40, 55));
    const end = addDays(today, 170);
    while (cursor < end) {
      const horizon = diffDays(today, cursor);
      // più vicino a oggi = calendario più pieno
      const gap = horizon < 30 ? int(0, 3) : horizon < 90 ? int(2, 8) : int(6, 18);
      const ci = addDays(cursor, gap);
      const nights = int(a.minNights, a.minNights + 4);
      const co = addDays(ci, nights);
      if (co > end) break;
      cursor = co;

      const [name, country] = SEED_GUESTS[guestIdx++ % SEED_GUESTS.length]!;
      const guests = int(1, a.guests);
      const q = computeQuote({ base_price_cents: a.base, high_season_price_cents: a.high, cleaning_fee_cents: a.cleaning, min_nights: a.minNights, guests: a.guests }, ci, co, guests);
      const source = pick(sources);
      const token = randomToken(32);
      const createdDaysAgo = horizon < 0 ? -horizon + int(10, 60) : int(2, 45);
      const created = new Date(Date.now() - createdDaysAgo * 86_400_000 - int(0, 86_000) * 1000);
      const email = `${name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, ".")}@example.com`;
      const [row] = await db.query<{ id: string }>(
        `INSERT INTO bookings (reference, apartment_id, check_in, check_out, guests, guest_name, guest_email, guest_phone, notes, status, source,
           payment_status, nights, accommodation_cents, cleaning_cents, total_cents, manage_token_hash, manage_token_enc, seen_by_admin, created_at, checkout_session_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmed',$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
         ON CONFLICT DO NOTHING RETURNING id::text`,
        [
          ref(),
          ids[a.slug],
          ci,
          co,
          guests,
          name,
          email,
          country === "IT" ? `+39 3${int(10, 49)} ${int(100, 999)} ${int(1000, 9999)}` : null,
          rnd() < 0.25 ? pick(["Arriveremo in serata, verso le 20.", "Viaggiamo con un cane di piccola taglia.", "È il nostro anniversario!", "Possibile una culla?"]) : null,
          source,
          source === "manual" ? pick(["paid", "offline"]) : "paid",
          q.nights,
          q.accommodationCents,
          q.cleaningCents,
          q.totalCents,
          sha256Hex(token),
          encryptSecret(token),
          horizon < -3 || rnd() < 0.8,
          created.toISOString(),
          // le prenotazioni dal sito hanno, come in produzione, la loro sessione di pagamento
          source === "website" ? `cs_demo_seed_${randomToken(12)}` : null,
        ]
      );
      if (row && source === "website") {
        await db.query(
          `INSERT INTO payments (id, provider, booking_id, amount_cents, status, created_at, updated_at)
           SELECT checkout_session_id, 'demo', id, total_cents, 'complete', created_at, created_at FROM bookings WHERE id=$1`,
          [row.id]
        );
      }
      if (row && horizon >= -2 && horizon < 40) recent.push({ id: row.id, name, apt: a.name, ci, co, total: q.totalCents });
    }
  }

  // un blocco del proprietario (manutenzione) e una prenotazione in attesa di pagamento
  const tor = SEED_APARTMENTS.find((a) => a.slug === "la-torre-del-sole")!;
  const blockStart = addDays(today, 120);
  await db.query(
    `INSERT INTO bookings (reference, apartment_id, check_in, check_out, guests, guest_name, guest_email, status, source, payment_status, nights, seen_by_admin, notes)
     VALUES ($1,$2,$3,$4,1,'Manutenzione straordinaria','—','blocked','block','offline',$5,true,'Lucidatura cotto e revisione infissi')
     ON CONFLICT DO NOTHING`,
    [ref(), ids[tor.slug], blockStart, addDays(blockStart, 6), 6]
  );

  // annullate (non occupano il calendario)
  for (let i = 0; i < 2; i++) {
    const a = pick(SEED_APARTMENTS);
    const ci = addDays(today, int(20, 60));
    await db.query(
      `INSERT INTO bookings (reference, apartment_id, check_in, check_out, guests, guest_name, guest_email, status, source, payment_status, nights, total_cents, seen_by_admin)
       VALUES ($1,$2,$3,$4,2,$5,'ospite@example.com','cancelled','website','refunded',3,$6,true) ON CONFLICT DO NOTHING`,
      [ref(), ids[a.slug], ci, addDays(ci, 3), pick(SEED_GUESTS)[0], a.base * 3 + a.cleaning]
    );
  }

  // --- area operativa: check-in/out già avvenuti, pulizie, tariffe ----------
  // soggiorni conclusi: arrivo alle 16:30 e partenza alle 10:00 (ora di Roma)
  await db.query(
    `UPDATE bookings SET checked_in_at = (check_in + time '16:30') AT TIME ZONE 'Europe/Rome',
                         checked_out_at = (check_out + time '10:00') AT TIME ZONE 'Europe/Rome'
      WHERE status='confirmed' AND check_out < $1::date`,
    [today]
  );
  // ospiti in casa (arrivati prima di oggi): check-in fatto, partenza oggi ancora da registrare
  await db.query(
    `UPDATE bookings SET checked_in_at = (check_in + time '17:00') AT TIME ZONE 'Europe/Rome'
      WHERE status='confirmed' AND check_in < $1::date AND check_out >= $1::date`,
    [today]
  );
  await db.query(
    `INSERT INTO booking_events (booking_id, kind, actor, created_at)
     SELECT id, 'check_in', 'Reception', checked_in_at FROM bookings WHERE checked_in_at IS NOT NULL AND check_out >= $1::date - 30
     UNION ALL
     SELECT id, 'check_out', 'Reception', checked_out_at FROM bookings WHERE checked_out_at IS NOT NULL AND check_out >= $1::date - 30`,
    [today]
  );
  // pulizie: chi è partito negli ultimi due giorni e non ha ospiti stanotte è da rifare
  const hk = await db.query<{ id: string; dirty: boolean }>(
    `SELECT a.id::text,
            EXISTS (SELECT 1 FROM bookings b WHERE b.apartment_id=a.id AND b.status='confirmed' AND b.check_out BETWEEN $1::date - 2 AND $1::date - 1)
            AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.apartment_id=a.id AND b.status='confirmed' AND b.check_in < $1::date AND b.check_out > $1::date) AS dirty
       FROM apartments a ORDER BY a.sort_order`,
    [today]
  );
  let firstDirty = true;
  for (const a of hk) {
    const status = a.dirty ? (firstDirty ? "in_progress" : "dirty") : "inspected";
    if (a.dirty) firstDirty = false;
    await db.query(
      `INSERT INTO housekeeping (apartment_id, status, note, updated_by, updated_at) VALUES ($1,$2,$3,$4, now() - interval '3 hours')
       ON CONFLICT (apartment_id) DO NOTHING`,
      [a.id, status, status === "in_progress" ? "Cambio biancheria e lavaggio terrazza" : null, status === "inspected" ? "Governante" : "Squadra pulizie"]
    );
  }
  // tariffe speciali: prossima occorrenza di ogni periodo
  const year = +today.slice(0, 4);
  const next = (m1: string, m2: string) => {
    const wrap = m2 < m1; // periodo a cavallo d'anno
    let y = year;
    if (`${y + (wrap ? 1 : 0)}-${m2}` < today) y += 1;
    return [`${y}-${m1}`, `${y + (wrap ? 1 : 0)}-${m2}`] as const;
  };
  const rules: [string, string | null, readonly [string, string], "percent" | "fixed", number][] = [
    ["Offerta d’autunno", null, next("11-03", "12-12"), "percent", -15],
    ["Capodanno al Casale", "casale-panorama", next("12-28", "01-02"), "fixed", 95_000],
    ["Settimana di Ferragosto", null, next("08-10", "08-20"), "percent", 20],
    ["Vendemmia", null, next("09-15", "10-10"), "percent", 10],
  ];
  for (const [name, slug, [start, end], kind, value] of rules) {
    await db.query(`INSERT INTO rate_rules (name, apartment_id, start_date, end_date, kind, value) VALUES ($1,$2,$3,$4,$5,$6)`, [
      name,
      slug ? ids[slug] : null,
      start,
      end,
      kind,
      value,
    ]);
  }

  // --- centro notifiche ----------------------------------------------------
  const latest = recent.sort((x, y) => (x.ci < y.ci ? -1 : 1)).slice(0, 4);
  const notes: [string, string, string, string | null, number, boolean][] = [
    ["newsletter.subscribed", "Nuova iscrizione alla newsletter", "anna.schmidt@example.com ha confermato l’iscrizione", "/admin/messaggi", 50, true],
    ["contact.message", "Nuovo messaggio dal sito", "Oliver Hughes · Disponibilità per un matrimonio a giugno", "/admin/messaggi", 26, true],
    ...latest.map(
      (b, i) =>
        ["booking.confirmed", `Nuova prenotazione · ${b.apt}`, `${b.name} · ${b.ci} → ${b.co} · € ${(b.total / 100).toLocaleString("it-IT")} pagati`, `/admin/prenotazioni?id=${b.id}`, 20 - i * 6, i > 1] as [
          string,
          string,
          string,
          string | null,
          number,
          boolean,
        ]
    ),
    ["contact.message", "Nuovo messaggio dal sito", "Francesca Galli · Richiesta per gruppo di 10 persone", "/admin/messaggi", 1, false],
  ];
  for (const [type, title, body, href, hoursAgo, read] of notes) {
    await db.query(
      `INSERT INTO notifications (type, title, body, href, created_at, read_at) VALUES ($1,$2,$3,$4, now() - ($5 || ' hours')::interval, CASE WHEN $6 THEN now() ELSE NULL END)`,
      [type, title, body, href, String(hoursAgo), read]
    );
  }

  // --- messaggi e newsletter ----------------------------------------------
  const messages = [
    ["Oliver Hughes", "oliver.hughes@example.com", "Disponibilità per un matrimonio a giugno", "Buongiorno, stiamo organizzando un piccolo matrimonio (30 persone) a metà giugno. Il Casale Panorama può ospitare un ricevimento all’aperto? Grazie!", 26],
    ["Francesca Galli", "francesca.galli@example.com", "Richiesta per gruppo di 10 persone", "Ciao! Siamo un gruppo di 10 amici, vorremmo prenotare il Casale e un appartamento per un weekend lungo di ottobre. Fate un prezzo per entrambi?", 1],
    ["Lukas Becker", "lukas.becker@example.com", "Ricarica auto elettrica", "Hallo, è disponibile una colonnina per la ricarica dell’auto elettrica in struttura?", 70],
  ] as const;
  for (const [name, email, subject, message, h] of messages) {
    await db.query(
      `INSERT INTO contact_messages (name, email, subject, message, handled, created_at) VALUES ($1,$2,$3,$4,$5, now() - ($6 || ' hours')::interval)`,
      [name, email, subject, message, h > 48, String(h)]
    );
  }
  const subs = ["anna.schmidt", "giulia.romano", "claire.dubois", "tom.van.dijk", "laura.conti", "charlotte.evans", "jonas.weber", "matteo.ricci", "emma.de.vries"];
  for (const [i, s] of subs.entries()) {
    await db.query(
      `INSERT INTO newsletter_subscribers (email, status, source, created_at, confirmed_at)
       VALUES ($1, $2, 'footer', now() - ($3 || ' days')::interval, CASE WHEN $2='confirmed' THEN now() - ($3 || ' days')::interval ELSE NULL END)
       ON CONFLICT (email) DO NOTHING`,
      [`${s}@example.com`, i === 4 ? "pending" : "confirmed", String(2 + i * 6)]
    );
  }

  // --- registro sicurezza e integrazioni ----------------------------------
  const sec: [string, string, string, object, number][] = [
    ["auth.login.success", "info", "93.41.12.8", { email: env.admin.email }, 30],
    ["webhook.verified", "info", "54.187.174.169", { type: "checkout.session.completed" }, 20],
    ["webhook.rejected.signature", "critical", "185.220.101.4", { reason: "signature_mismatch" }, 14],
    ["webhook.rejected.ip", "critical", "45.155.205.233", { reason: "ip_not_allowlisted" }, 9],
    ["rate.limited", "warning", "103.152.18.77", { route: "/api/contact" }, 5],
    ["turnstile.failed", "warning", "103.152.18.77", { route: "/api/newsletter" }, 5],
    ["webhook.verified", "info", "3.18.12.63", { type: "checkout.session.completed" }, 2],
  ];
  for (const [kind, severity, ip, detail, h] of sec) {
    await db.query(
      `INSERT INTO security_events (kind, severity, ip, path, detail, created_at) VALUES ($1,$2,$3,$4,$5::jsonb, now() - ($6 || ' hours')::interval)`,
      [kind, severity, ip, kind.startsWith("webhook") ? "/api/webhooks/stripe" : kind.startsWith("auth") ? "/admin/login" : "/api", JSON.stringify(detail), String(h)]
    );
  }
  for (const b of latest.slice(0, 2)) {
    const payload = JSON.stringify({ event: "booking.confirmed", data: { apartment: b.apt, checkIn: b.ci, checkOut: b.co } });
    await db.query(
      `INSERT INTO integration_events (direction, event, target, payload, signature, status) VALUES ('outbound','booking.confirmed',$1,$2,$3,'demo-registrato')`,
      ["bookings.core829.net (demo: non inviato)", payload, signEventHeader(env.core829.secret, payload)]
    );
  }
}
