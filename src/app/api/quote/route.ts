import { getApartmentBySlug, busyRanges } from "@/lib/data/apartments";
import { pricedApartment } from "@/lib/data/rates";
import { BookingError, expireStaleHolds, validateStay } from "@/lib/data/bookings";
import { computeQuote } from "@/lib/pricing";
import { guardBrowserPost, readJson } from "@/lib/security/guard";
import { json } from "@/lib/security/request";
import { signQuote } from "@/lib/security/quote-token";
import { fieldErrors, quoteRequestSchema } from "@/lib/validation";

/**
 * Preventivo calcolato dal server + token firmato.
 * Il token andrà rimandato nell'header `X-Quote-Signature` per prenotare.
 */
export async function POST(req: Request) {
  const g = await guardBrowserPost(req, { route: "/api/quote", limit: 60, windowMs: 60_000 });
  if ("error" in g) return g.error;

  let body: unknown;
  try {
    body = await readJson(req, 4096);
  } catch {
    return json({ error: "Richiesta non valida" }, { status: 400 });
  }
  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Dati non validi", fields: fieldErrors(parsed.error) }, { status: 400 });
  const { apartment: slug, checkIn, checkOut, guests } = parsed.data;

  const apartment = await getApartmentBySlug(slug);
  if (!apartment) return json({ error: "Residenza non trovata" }, { status: 404 });

  try {
    validateStay(apartment, checkIn, checkOut, guests);
  } catch (e) {
    if (e instanceof BookingError) return json({ error: e.message, code: e.code }, { status: 422 });
    throw e;
  }

  await expireStaleHolds();
  const busy = await busyRanges(apartment.id, checkIn, checkOut);
  if (busy.length > 0) return json({ error: "Le date selezionate non sono disponibili.", code: "unavailable" }, { status: 409 });

  const quote = computeQuote(await pricedApartment(apartment), checkIn, checkOut, guests);
  const token = await signQuote({ apt: apartment.slug, ci: checkIn, co: checkOut, g: guests, total: quote.totalCents });
  return json({ quote, token, apartment: { name: apartment.name, slug: apartment.slug } });
}
