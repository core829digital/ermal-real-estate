"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getApartmentById, updateApartment } from "@/lib/data/apartments";
import { pricedApartment } from "@/lib/data/rates";
import { adminCreateBooking, adminUpdateBooking, BookingError, bookingSecrets, getBooking, markSeen, validateStay } from "@/lib/data/bookings";
import { markAllRead, markRead } from "@/lib/data/notifications";
import { getDb, resetDemoData } from "@/lib/db/client";
import { refundIfPossible } from "@/lib/payments/checkout";
import { checkoutCompletedEvent, deliverSimulated } from "@/lib/payments/simulator";
import { computeQuote } from "@/lib/pricing";
import { emitIntegrationEvent } from "@/lib/integrations/core829";
import { onBookingCancelled, onBookingConfirmed } from "@/lib/services/booking-events";
import { signEventHeader } from "@/lib/security/crypto";
import { env, isDemo } from "@/lib/env";
import { apartmentUpdateSchema, fieldErrors, internalNotesSchema, manualBookingSchema, rateRuleSchema } from "@/lib/validation";
import { logBookingEvent, registerCheckIn, registerCheckOut, setHousekeeping, setInternalNotes, undoStay, type HousekeepingStatus, type StayError } from "@/lib/data/operations";
import { createRateRule, deleteRateRule, setRateRuleActive } from "@/lib/data/rates";

/**
 * Server Actions del backoffice.
 * Ognuna verifica la sessione admin (requireAdmin) e valida l'input con Zod:
 * le Server Action sono endpoint POST raggiungibili direttamente.
 */
export type ActionResult = { ok: true; message?: string; data?: unknown } | { ok: false; error: string; fields?: Record<string, string> };

const uuid = z.uuid();

const ACTION_LOG: Record<string, [kind: "status" | "payment", detail: string]> = {
  confirm: ["status", "Confermata manualmente"],
  cancel: ["status", "Annullata"],
  refund_cancel: ["status", "Annullata con rimborso"],
  mark_paid: ["payment", "Segnata come pagata"],
  mark_unpaid: ["payment", "Segnata come da pagare"],
};

export async function bookingAction(id: string, action: "confirm" | "cancel" | "mark_paid" | "mark_unpaid" | "seen" | "refund_cancel"): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  const before = await getBooking(id);
  if (!before) return { ok: false, error: "Prenotazione non trovata" };
  try {
    if (action === "seen") await markSeen(id);
    else if (action === "refund_cancel") {
      const { paymentIntentId } = await bookingSecrets(id);
      const refunded = before.paymentStatus === "paid" ? await refundIfPossible(paymentIntentId) : false;
      await adminUpdateBooking(id, "cancel");
      if (refunded) await getDb().then((db) => db.query(`UPDATE bookings SET payment_status='refunded' WHERE id=$1`, [id]));
      await onBookingCancelled(id, "admin");
    } else {
      await adminUpdateBooking(id, action);
      if (action === "confirm" && before.status !== "confirmed") await onBookingConfirmed(id);
      if (action === "cancel" && before.status !== "cancelled") await onBookingCancelled(id, "admin");
    }
  } catch (e) {
    if (e instanceof BookingError) return { ok: false, error: e.message };
    throw e;
  }
  const log = ACTION_LOG[action];
  if (log) await logBookingEvent(id, log[0], log[1], admin.name);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Aggiornato" };
}

// ---------------------------------------------------------------------------
// Area operativa
// ---------------------------------------------------------------------------
const STAY_ERROR: Record<StayError, string> = {
  not_found: "Prenotazione non trovata",
  not_confirmed: "Solo le prenotazioni confermate possono fare il check-in",
  too_early: "Il check-in si registra dal giorno di arrivo",
  not_checked_in: "Prima va registrato il check-in",
  already: "Già registrato",
};

export async function stayAction(id: string, action: "check_in" | "check_out" | "undo_check_in" | "undo_check_out"): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  if (action === "undo_check_in" || action === "undo_check_out") {
    await undoStay(id, action === "undo_check_in" ? "check_in" : "check_out", admin.name);
  } else {
    const err = action === "check_in" ? await registerCheckIn(id, admin.name) : await registerCheckOut(id, admin.name);
    if (err) return { ok: false, error: STAY_ERROR[err] };
  }
  revalidatePath("/admin", "layout");
  const msg = { check_in: "Check-in registrato", check_out: "Check-out registrato · residenza da pulire", undo_check_in: "Check-in annullato", undo_check_out: "Check-out annullato" };
  return { ok: true, message: msg[action] };
}

export async function saveInternalNotes(id: string, notes: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  const parsed = internalNotesSchema.safeParse(notes);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Testo non valido" };
  const before = await getBooking(id);
  if (!before) return { ok: false, error: "Prenotazione non trovata" };
  const next = parsed.data || null;
  if ((before.internalNotes ?? null) !== next) await setInternalNotes(id, next, admin.name);
  revalidatePath(`/admin/prenotazioni/${id}`);
  return { ok: true, message: "Note salvate" };
}

const HK = ["dirty", "in_progress", "clean", "inspected"] as const;
export async function housekeepingAction(apartmentId: string, status: HousekeepingStatus, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(apartmentId).success || !HK.includes(status)) return { ok: false, error: "Dati non validi" };
  const cleanNote = typeof note === "string" ? note.trim().slice(0, 200) || null : null;
  await setHousekeeping(apartmentId, status, admin.name, cleanNote);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function createRateRuleAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = rateRuleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Controlla i campi", fields: fieldErrors(parsed.error) };
  const r = parsed.data;
  if (r.apartmentId && !(await getApartmentById(r.apartmentId))) return { ok: false, error: "Residenza non trovata" };
  await createRateRule({ ...r, value: r.kind === "fixed" ? Math.round(r.value * 100) : r.value });
  revalidatePath("/admin/tariffe");
  revalidatePath("/appartamenti", "layout");
  return { ok: true, message: "Tariffa creata: vale da subito per i nuovi preventivi" };
}

export async function rateRuleAction(id: string, action: "activate" | "deactivate" | "delete"): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  if (action === "delete") await deleteRateRule(id);
  else await setRateRuleActive(id, action === "activate");
  revalidatePath("/admin/tariffe");
  revalidatePath("/appartamenti", "layout");
  return { ok: true };
}

export async function createManualBooking(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = manualBookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Controlla i campi", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const apartment = await getApartmentById(d.apartmentId);
  if (!apartment) return { ok: false, error: "Residenza non trovata" };
  try {
    // il backoffice può registrare anche soggiorni passati o sotto il minimo notti
    validateStay(apartment, d.checkIn, d.checkOut, Math.min(d.guests, apartment.guests), { allowPast: true });
    if (d.guests > apartment.guests) return { ok: false, error: `Capienza massima: ${apartment.guests} ospiti`, fields: { guests: "Oltre la capienza" } };
    const booking = await adminCreateBooking({
      apartment,
      checkIn: d.checkIn,
      checkOut: d.checkOut,
      guests: d.guests,
      name: d.kind === "block" ? d.name || "Blocco proprietario" : d.name,
      email: d.email,
      phone: d.phone,
      notes: d.notes,
      kind: d.kind,
      paymentStatus: d.paymentStatus,
      quote: computeQuote(await pricedApartment(apartment), d.checkIn, d.checkOut, d.guests),
    });
    await emitIntegrationEvent(d.kind === "block" ? "booking.blocked" : "booking.confirmed", booking);
    revalidatePath("/admin", "layout");
    return { ok: true, message: d.kind === "block" ? "Date bloccate" : `Prenotazione ${booking.reference} creata`, data: { id: booking.id } };
  } catch (e) {
    if (e instanceof BookingError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function saveApartment(id: string, input: unknown): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  const parsed = apartmentUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Controlla i campi evidenziati", fields: fieldErrors(parsed.error) };
  const a = await getApartmentById(id);
  if (!a) return { ok: false, error: "Residenza non trovata" };
  await updateApartment(id, parsed.data);
  revalidatePath("/admin/appartamenti");
  revalidatePath(`/appartamenti/${a.slug}`);
  revalidatePath("/", "layout");
  return { ok: true, message: "Modifiche salvate e pubblicate" };
}

export async function notificationsAction(action: "read_all" | "read", id?: string): Promise<ActionResult> {
  await requireAdmin();
  if (action === "read_all") await markAllRead();
  else if (id && uuid.safeParse(id).success) await markRead(id);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function markMessageHandled(id: string, handled: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "ID non valido" };
  const db = await getDb();
  await db.query(`UPDATE contact_messages SET handled=$2 WHERE id=$1`, [id, handled]);
  revalidatePath("/admin/messaggi");
  return { ok: true };
}

/**
 * Simulazioni di attacco (solo demo): dimostrano al cliente che la pipeline
 * webhook rifiuta firme false, IP non Stripe, replay, duplicati e importi
 * manomessi. Gli esiti reali vengono registrati nel registro di sicurezza.
 */
const ATTACKS = ["valid", "bad_signature", "foreign_ip", "replay", "duplicate", "tampered_amount", "core829_bad_signature"] as const;
export type AttackKind = (typeof ATTACKS)[number];

export async function simulateAttack(kind: AttackKind): Promise<ActionResult> {
  await requireAdmin();
  if (!isDemo) return { ok: false, error: "Disponibile solo in modalità demo" };
  if (!ATTACKS.includes(kind)) return { ok: false, error: "Simulazione sconosciuta" };

  // una prenotazione di riferimento per costruire eventi realistici
  const db = await getDb();
  const [ref] = await db.query<{ id: string; reference: string; total_cents: number; checkout_session_id: string | null }>(
    `SELECT id::text, reference, total_cents, checkout_session_id FROM bookings WHERE status='confirmed' AND checkout_session_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`
  );
  const base = ref ?? { id: "00000000-0000-4000-8000-000000000000", reference: "CN-TEST00", total_cents: 10000, checkout_session_id: "cs_demo_inesistente000" };
  const event = checkoutCompletedEvent({ id: base.checkout_session_id ?? "cs_demo_x", bookingId: base.id, reference: base.reference, amountCents: base.total_cents });

  let result;
  switch (kind) {
    case "valid":
      result = await deliverSimulated(event);
      break;
    case "bad_signature":
      result = await deliverSimulated(event, { forgeSecret: true });
      break;
    case "foreign_ip":
      result = await deliverSimulated(event, { ip: "185.220.101.42" });
      break;
    case "replay":
      result = await deliverSimulated(event, { ageSeconds: 3600 });
      break;
    case "duplicate": {
      await deliverSimulated(event);
      result = await deliverSimulated(event);
      break;
    }
    case "tampered_amount": {
      const tampered = checkoutCompletedEvent({ id: base.checkout_session_id ?? "cs_demo_x", bookingId: base.id, reference: base.reference, amountCents: 100 });
      result = await deliverSimulated(tampered);
      break;
    }
    case "core829_bad_signature": {
      // richiesta reale all'endpoint di integrazione, firmata con una chiave sbagliata
      const { POST } = await import("@/app/api/integrations/core829/route");
      const payload = JSON.stringify({ event: "availability.block", data: { reference: "EXT-1", apartment: "il-cipresso", checkIn: "2030-01-01", checkOut: "2030-01-03", guests: 2 } });
      const res = await POST(
        new Request(`${env.siteUrl}/api/integrations/core829`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-core829-signature": signEventHeader("chiave-di-un-attaccante", payload), "x-forwarded-for": "203.0.113.7" },
          body: payload,
        })
      );
      result = {
        status: res.status,
        outcome: res.status === 401 ? "Rifiutato: firma X-Core829-Signature non valida" : `Risposta ${res.status}`,
        checks: [{ name: "Firma HMAC X-Core829-Signature", ok: res.status !== 401 ? true : false, detail: res.status === 401 ? "Firma non corrispondente al segreto condiviso" : "Accettata" }],
      };
      break;
    }
  }
  revalidatePath("/admin/sicurezza");
  return { ok: true, data: result };
}

export async function resetDemo(): Promise<ActionResult> {
  await requireAdmin();
  if (!isDemo) return { ok: false, error: "Disponibile solo in modalità demo" };
  await resetDemoData();
  revalidatePath("/", "layout");
  return { ok: true, message: "Dati demo ripristinati" };
}

