import { z } from "zod";
import { isIsoDate } from "./dates";
import { sanitizeEmail, sanitizePhone, sanitizeText } from "./security/sanitize";

/**
 * Validazione + sanitizzazione di ogni input esterno.
 * Pipeline: sanitize (normalizza) → validate (vincoli rigidi) → tipizzazione.
 * Gli schemi sono `strict`: campi sconosciuti → richiesta rifiutata (mass-assignment).
 */

const text = (max: number, min = 1, multiline = false) =>
  z
    .string()
    .max(max * 2) // limite grezzo prima della normalizzazione (anti payload enormi)
    .transform((v) => sanitizeText(v, { maxLength: max, multiline }))
    .pipe(z.string().min(min, "Campo obbligatorio").max(max));

const optionalText = (max: number, multiline = false) =>
  z
    .string()
    .max(max * 2)
    .optional()
    .transform((v) => (v ? sanitizeText(v, { maxLength: max, multiline }) : undefined))
    .transform((v) => (v ? v : undefined));

export const emailSchema = z
  .string()
  .max(320)
  .transform(sanitizeEmail)
  .pipe(z.email("Email non valida").max(254));

const phone = z
  .string()
  .max(64)
  .optional()
  .transform((v) => (v ? sanitizePhone(v) : undefined))
  .pipe(z.string().regex(/^[+\d][\d\s()\-]{5,30}$/, "Telefono non valido").optional());

export const isoDate = z.string().refine(isIsoDate, "Data non valida (YYYY-MM-DD)");
export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug non valido").max(64);

export const stayFields = {
  apartment: slugSchema,
  checkIn: isoDate,
  checkOut: isoDate,
  guests: z.coerce.number().int().min(1).max(20),
};

export const quoteRequestSchema = z.object(stayFields).strict();

export const bookingRequestSchema = z
  .object({
    ...stayFields,
    name: text(80, 2),
    email: emailSchema,
    phone,
    notes: optionalText(800, true),
    privacy: z.literal(true, { message: "È necessario accettare l’informativa privacy" }),
    turnstileToken: z.string().min(1, "Verifica anti-bot mancante").max(2048),
  })
  .strict();

export const contactSchema = z
  .object({
    name: text(80, 2),
    email: emailSchema,
    phone,
    subject: text(120, 2),
    message: text(2000, 10, true),
    apartment: slugSchema.optional(),
    privacy: z.literal(true, { message: "È necessario accettare l’informativa privacy" }),
    turnstileToken: z.string().min(1, "Verifica anti-bot mancante").max(2048),
    // honeypot: un campo invisibile che gli umani lasciano vuoto
    website: z.string().max(0, "Richiesta non valida").optional(),
  })
  .strict();

export const newsletterSchema = z
  .object({
    email: emailSchema,
    turnstileToken: z.string().min(1, "Verifica anti-bot mancante").max(2048),
    website: z.string().max(0).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(8).max(200),
    turnstileToken: z.string().min(1, "Verifica anti-bot mancante").max(2048),
  })
  .strict();

const cents = z.coerce.number().int().min(0).max(10_000_000);

export const apartmentUpdateSchema = z
  .object({
    name: text(60, 2),
    tagline: text(140, 4),
    description: text(4000, 20, true),
    category: text(40, 2),
    guests: z.coerce.number().int().min(1).max(20),
    bedrooms: z.coerce.number().int().min(0).max(20),
    bathrooms: z.coerce.number().int().min(0).max(20),
    sizeSqm: z.coerce.number().int().min(10).max(2000),
    basePriceCents: cents.refine((v) => v >= 1000, "Prezzo minimo 10 €"),
    highSeasonPriceCents: cents.refine((v) => v >= 1000, "Prezzo minimo 10 €"),
    cleaningFeeCents: cents,
    minNights: z.coerce.number().int().min(1).max(30),
    active: z.boolean(),
    amenities: z.array(text(60, 2)).max(40),
    photos: z
      .array(
        z
          .object({
            src: z
              .string()
              .max(500)
              .refine(
                (v) => /^\/images\/[a-z0-9\-]+\.(jpg|jpeg|png|webp|avif)$/i.test(v) || /^https:\/\/images\.unsplash\.com\/[\w\-./?=&%]+$/.test(v),
                "Sono ammesse solo immagini locali o da images.unsplash.com"
              ),
            alt: text(160, 3),
          })
          .strict()
      )
      .min(1, "Almeno una foto")
      .max(24),
  })
  .strict();

export const manualBookingSchema = z
  .object({
    apartmentId: z.uuid(),
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(20),
    name: text(80, 2),
    email: emailSchema.optional().or(z.literal("").transform(() => undefined)),
    phone: phone.or(z.literal("").transform(() => undefined)),
    notes: optionalText(800, true),
    kind: z.enum(["booking", "block"]),
    paymentStatus: z.enum(["unpaid", "paid", "offline"]),
  })
  .strict();

export const rateRuleSchema = z
  .object({
    name: text(60, 2),
    apartmentId: z.uuid().nullable(),
    start: isoDate,
    end: isoDate,
    kind: z.enum(["percent", "fixed"]),
    /** percent: variazione in punti percentuali; fixed: euro a notte (convertiti in centesimi dall'azione). */
    value: z.coerce.number().finite(),
    active: z.boolean().default(true),
  })
  .strict()
  .refine((r) => r.end >= r.start, { path: ["end"], message: "La fine deve seguire l'inizio" })
  .refine((r) => (r.kind === "percent" ? Number.isInteger(r.value) && r.value >= -90 && r.value <= 300 && r.value !== 0 : r.value >= 1 && r.value <= 20_000), {
    path: ["value"],
    message: "Valore non valido: da −90% a +300% (diverso da 0), oppure da 1 a 20.000 € a notte",
  });

export const internalNotesSchema = z.string().trim().max(2000, "Massimo 2000 caratteri");

export type BookingRequest = z.infer<typeof bookingRequestSchema>;
export type ApartmentUpdate = z.infer<typeof apartmentUpdateSchema>;

/** Converte un errore Zod in un dizionario campo → messaggio per i form. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
