import { getApartmentBySlug, busyRanges } from "@/lib/data/apartments";
import { addDays, eachNight, isIsoDate, todayInRome } from "@/lib/dates";
import { nightlyRate } from "@/lib/pricing";
import { clientIp, json, rateLimit } from "@/lib/security/request";
import { pricedApartment } from "@/lib/data/rates";
import { expireStaleHolds } from "@/lib/data/bookings";
import { slugSchema } from "@/lib/validation";

/**
 * Disponibilità pubblica di una residenza: periodi occupati + tariffa per notte.
 * Nessun dato personale degli ospiti viene esposto.
 */
export async function GET(req: Request) {
  const ip = clientIp(req.headers);
  if (!rateLimit(`availability:${ip}`, 90, 60_000).ok) return json({ error: "Troppe richieste" }, { status: 429 });

  const url = new URL(req.url);
  const slug = slugSchema.safeParse(url.searchParams.get("apartment"));
  const from = url.searchParams.get("from") ?? todayInRome();
  const to = url.searchParams.get("to") ?? addDays(from, 92);
  if (!slug.success || !isIsoDate(from) || !isIsoDate(to) || to <= from || eachNight(from, to).length > 400) {
    return json({ error: "Parametri non validi" }, { status: 400 });
  }
  const apartment = await getApartmentBySlug(slug.data);
  if (!apartment) return json({ error: "Residenza non trovata" }, { status: 404 });

  await expireStaleHolds();
  const busy = await busyRanges(apartment.id, from, to);
  const priced = await pricedApartment(apartment);
  const prices = Object.fromEntries(eachNight(from, to).map((d) => [d, nightlyRate(priced, d)]));
  return json({ busy, prices, minNights: apartment.minNights, maxGuests: apartment.guests, today: todayInRome() });
}
