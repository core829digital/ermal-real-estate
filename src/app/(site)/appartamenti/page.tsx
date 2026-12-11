import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BedDouble, Bath, Maximize, Users } from "lucide-react";
import { QuickSearch } from "@/components/home/QuickSearch";
import { Reveal } from "@/components/motion/Reveal";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { busyRanges, listApartments } from "@/lib/data/apartments";
import { pricedApartments } from "@/lib/data/rates";
import { expireStaleHolds } from "@/lib/data/bookings";
import { diffDays, formatDateShort, isIsoDate, todayInRome } from "@/lib/dates";
import { computeQuote, formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Residenze",
  description: "Casale con piscina, suite e appartamenti indipendenti sulle colline di Costallaia. Verifica la disponibilità e prenota online.",
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ApartmentsPage({ searchParams }: PageProps<"/appartamenti">) {
  const sp = await searchParams;
  const ci = one(sp.arrivo);
  const co = one(sp.partenza);
  const guestsRaw = Number(one(sp.ospiti) ?? 0);
  const guests = Number.isInteger(guestsRaw) && guestsRaw >= 1 && guestsRaw <= 20 ? guestsRaw : null;
  const hasDates = Boolean(ci && co && isIsoDate(ci) && isIsoDate(co) && co > ci && ci >= todayInRome() && diffDays(ci, co) <= 60);

  const apartments = await listApartments();
  if (hasDates) await expireStaleHolds();
  const priced = hasDates ? await pricedApartments(apartments) : null;
  const results = await Promise.all(
    apartments.map(async (a) => {
      const fits = guests ? a.guests >= guests : true;
      if (!hasDates) return { a, fits, available: null as boolean | null, total: null as number | null, minOk: true };
      const busy = await busyRanges(a.id, ci!, co!);
      const minOk = diffDays(ci!, co!) >= a.minNights;
      const q = computeQuote(priced!.get(a.id)!, ci!, co!, guests ?? 1);
      return { a, fits, available: busy.length === 0, total: q.totalCents, minOk };
    })
  );
  const sorted = [...results].sort((x, y) => Number(y.fits && y.available !== false && y.minOk) - Number(x.fits && x.available !== false && x.minOk));
  const qs = hasDates ? `?arrivo=${ci}&partenza=${co}&ospiti=${guests ?? 2}` : guests ? `?ospiti=${guests}` : "";
  const availableCount = results.filter((r) => r.fits && r.available !== false && r.minOk).length;

  return (
    <>
      <section className="container-x pt-40 pb-14 sm:pt-48">
        <p className="eyebrow">Le residenze</p>
        <SplitReveal as="h1" immediate className="display mt-5 max-w-5xl text-[clamp(3rem,8vw,7.5rem)]">
          Scegli la tua <em className="text-accent">finestra</em> sulle colline.
        </SplitReveal>
        <p className="mt-6 max-w-xl leading-relaxed text-fg-muted">Sei residenze indipendenti, dalla suite per due al casale per otto. Seleziona le date per vedere disponibilità e prezzo esatto.</p>
        <div className="mt-12">
          <QuickSearch className="mx-0" initial={{ checkIn: hasDates ? ci : undefined, checkOut: hasDates ? co : undefined, guests: guests ?? 2 }} />
        </div>
      </section>

      <section id="risultati" aria-label="Elenco residenze" className="container-x scroll-mt-28 pb-32">
        <p className="mb-8 text-sm text-fg-muted" aria-live="polite">
          {hasDates ? (
            <>
              <strong className="font-semibold text-fg">{availableCount}</strong> {availableCount === 1 ? "residenza disponibile" : "residenze disponibili"} dal {formatDateShort(ci!)} al {formatDateShort(co!)}
              {guests ? ` per ${guests} ${guests === 1 ? "ospite" : "ospiti"}` : ""}.
            </>
          ) : (
            <>{apartments.length} residenze · prezzi a notte, IVA inclusa</>
          )}
        </p>
        <div className="grid gap-x-8 gap-y-16 md:grid-cols-2">
          {sorted.map(({ a, fits, available, total, minOk }, i) => {
            const ok = fits && available !== false && minOk;
            return (
              <Reveal key={a.slug} delay={(i % 2) * 0.1} as="article" className={cn(!ok && "opacity-60")}>
                <Link href={`/appartamenti/${a.slug}${qs}`} className="group block">
                  <div className="relative aspect-[16/11] overflow-hidden rounded-[2rem] bg-bg-elev">
                    <Image src={a.photos[0]?.src ?? "/images/casale-piscina.jpg"} alt={a.photos[0]?.alt ?? a.name} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition-all duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] group-hover:opacity-0" />
                    {a.photos[1] && (
                      <Image src={a.photos[1].src} alt="" aria-hidden fill sizes="(min-width:768px) 50vw, 100vw" className="scale-[1.08] object-cover opacity-0 transition-all duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 group-hover:opacity-100" />
                    )}
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="rounded-full bg-white/90 px-3 py-1.5 text-[0.68rem] font-semibold tracking-[0.14em] text-inchiostro uppercase backdrop-blur">{a.category}</span>
                      {hasDates && (
                        <span className={cn("rounded-full px-3 py-1.5 text-[0.68rem] font-semibold backdrop-blur", ok ? "bg-[#2F7A55]/90 text-white" : "bg-inchiostro/85 text-white")}>
                          {ok ? "Disponibile" : !fits ? `Max ${a.guests} ospiti` : !minOk ? `Min. ${a.minNights} notti` : "Non disponibile"}
                        </span>
                      )}
                    </div>
                    <span className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-white text-inchiostro opacity-0 shadow-soft transition-all duration-500 group-hover:rotate-45 group-hover:opacity-100">
                      <ArrowUpRight className="size-5" />
                    </span>
                  </div>
                  <div className="mt-6 flex items-start justify-between gap-6">
                    <div>
                      <h2 className="display text-4xl transition-colors group-hover:text-accent sm:text-5xl">{a.name}</h2>
                      <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-fg-muted">{a.tagline}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      {hasDates && total && ok ? (
                        <>
                          <p className="text-xl font-semibold tabular-nums">{formatEuro(total)}</p>
                          <p className="text-xs text-fg-subtle">totale {diffDays(ci!, co!)} notti</p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-fg-subtle">da</p>
                          <p className="text-xl font-semibold tabular-nums">{formatEuro(a.basePriceCents)}</p>
                          <p className="text-xs text-fg-subtle">a notte</p>
                        </>
                      )}
                    </div>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-fg-muted">
                    <li className="inline-flex items-center gap-2">
                      <Users className="size-4 text-brand-fg" strokeWidth={1.75} /> {a.guests} ospiti
                    </li>
                    <li className="inline-flex items-center gap-2">
                      <BedDouble className="size-4 text-brand-fg" strokeWidth={1.75} /> {a.bedrooms} {a.bedrooms === 1 ? "camera" : "camere"}
                    </li>
                    <li className="inline-flex items-center gap-2">
                      <Bath className="size-4 text-brand-fg" strokeWidth={1.75} /> {a.bathrooms} {a.bathrooms === 1 ? "bagno" : "bagni"}
                    </li>
                    <li className="inline-flex items-center gap-2">
                      <Maximize className="size-4 text-brand-fg" strokeWidth={1.75} /> {a.sizeSqm} m²
                    </li>
                  </ul>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
    </>
  );
}
