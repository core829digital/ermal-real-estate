import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Bath, BedDouble, Check, Clock, Maximize, ShieldCheck, Users } from "lucide-react";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { Gallery } from "@/components/booking/Gallery";
import { Reveal } from "@/components/motion/Reveal";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { getApartmentBySlug, listApartments } from "@/lib/data/apartments";
import { FREE_CANCELLATION_DAYS } from "@/lib/data/bookings";
import { isIsoDate } from "@/lib/dates";
import { env, paymentsMode } from "@/lib/env";
import { formatEuro } from "@/lib/pricing";
import { safeJsonLd } from "@/lib/security/sanitize";
import { site } from "@/lib/site";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params }: PageProps<"/appartamenti/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getApartmentBySlug(slug);
  if (!a) return { title: "Residenza non trovata" };
  return {
    title: `${a.name} · ${a.category}`,
    description: `${a.tagline} Fino a ${a.guests} ospiti, da ${formatEuro(a.basePriceCents)} a notte.`,
    openGraph: { images: a.photos[0] ? [{ url: a.photos[0].src, alt: a.photos[0].alt }] : undefined },
  };
}

export default async function ApartmentPage({ params, searchParams }: PageProps<"/appartamenti/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const a = await getApartmentBySlug(slug);
  if (!a) notFound();
  const others = (await listApartments()).filter((x) => x.slug !== a.slug).slice(0, 3);

  const ci = one(sp.arrivo);
  const co = one(sp.partenza);
  const g = Number(one(sp.ospiti));
  const cancelled = one(sp.pagamento) === "annullato";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name: `${a.name} · ${site.name}`,
    description: a.description,
    url: `${env.siteUrl}/appartamenti/${a.slug}`,
    image: a.photos.map((p) => `${env.siteUrl}${p.src}`),
    numberOfRooms: a.bedrooms,
    occupancy: { "@type": "QuantitativeValue", maxValue: a.guests },
    floorSize: { "@type": "QuantitativeValue", value: a.sizeSqm, unitCode: "MTK" },
    amenityFeature: a.amenities.map((x) => ({ "@type": "LocationFeatureSpecification", name: x, value: true })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <section className="container-x pt-32 sm:pt-36">
        <nav aria-label="Percorso" className="mb-6 text-sm text-fg-subtle">
          <Link href="/appartamenti" className="link-underline">
            Residenze
          </Link>{" "}
          / <span className="text-fg-muted">{a.name}</span>
        </nav>
        {cancelled && (
          <p role="status" className="mb-6 rounded-2xl border border-warning/30 bg-warning/10 px-5 py-4 text-sm text-fg">
            Il pagamento è stato annullato: nessun addebito è stato effettuato e le date sono di nuovo libere. Puoi riprovare quando vuoi.
          </p>
        )}
        <Gallery photos={a.photos} name={a.name} />
      </section>

      <section className="container-x grid gap-14 pt-14 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="eyebrow">{a.category}</p>
          <SplitReveal as="h1" immediate className="display mt-4 text-6xl sm:text-8xl">
            {a.name}
          </SplitReveal>
          <p className="mt-5 text-xl leading-relaxed text-fg-muted">{a.tagline}</p>

          <ul className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-4">
            {[
              { icon: Users, v: `${a.guests}`, l: "ospiti" },
              { icon: BedDouble, v: `${a.bedrooms}`, l: a.bedrooms === 1 ? "camera" : "camere" },
              { icon: Bath, v: `${a.bathrooms}`, l: a.bathrooms === 1 ? "bagno" : "bagni" },
              { icon: Maximize, v: `${a.sizeSqm} m²`, l: "superficie" },
            ].map((x) => (
              <li key={x.l} className="bg-bg px-5 py-5">
                <x.icon className="size-5 text-brand-fg" strokeWidth={1.6} />
                <p className="mt-3 text-2xl font-semibold">{x.v}</p>
                <p className="text-sm text-fg-subtle">{x.l}</p>
              </li>
            ))}
          </ul>

          <Reveal className="mt-14">
            <h2 className="display text-4xl">La residenza</h2>
            <div className="mt-5 space-y-4 text-[1.05rem] leading-[1.8] text-fg-muted">
              {a.description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </Reveal>

          {a.highlights.length > 0 && (
            <Reveal className="mt-14">
              <h2 className="display text-4xl">Perché sceglierla</h2>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {a.highlights.map((h) => (
                  <li key={h} className="flex gap-3 rounded-2xl bg-brand-mist p-5 text-[0.95rem] leading-relaxed">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand text-inchiostro">
                      <Check className="size-3.5" strokeWidth={2.5} />
                    </span>
                    {h}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          <Reveal className="mt-14">
            <h2 className="display text-4xl">Servizi</h2>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {a.amenities.map((x) => (
                <li key={x} className="flex items-center gap-3 border-b border-line py-3 text-[0.95rem]">
                  <Check className="size-4 text-brand-fg" />
                  {x}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Clock, t: "Check-in", d: site.contacts.checkIn },
              { icon: Clock, t: "Check-out", d: site.contacts.checkOut },
              { icon: ShieldCheck, t: "Cancellazione", d: `Gratuita fino a ${FREE_CANCELLATION_DAYS} giorni dall’arrivo` },
            ].map((x) => (
              <div key={x.t} className="rounded-2xl border border-line p-5">
                <x.icon className="size-5 text-brand-fg" strokeWidth={1.6} />
                <p className="mt-3 font-semibold">{x.t}</p>
                <p className="mt-1 text-sm text-fg-muted">{x.d}</p>
              </div>
            ))}
          </Reveal>
        </div>

        <aside className="lg:col-span-5" aria-label="Prenotazione">
          <div className="lg:sticky lg:top-28">
            <BookingWidget
              slug={a.slug}
              name={a.name}
              maxGuests={a.guests}
              minNights={a.minNights}
              fromCents={a.basePriceCents}
              paymentsDemo={paymentsMode === "demo"}
              initial={{
                checkIn: ci && isIsoDate(ci) ? ci : undefined,
                checkOut: co && isIsoDate(co) ? co : undefined,
                guests: Number.isInteger(g) && g > 0 ? g : undefined,
              }}
            />
          </div>
        </aside>
      </section>

      <section className="border-t border-line bg-bg-elev py-24" aria-labelledby="altre">
        <div className="container-x">
          <h2 id="altre" className="display text-5xl">
            Altre residenze
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {others.map((o) => (
              <Link key={o.slug} href={`/appartamenti/${o.slug}`} className="group">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <Image src={o.photos[0]?.src ?? ""} alt={o.photos[0]?.alt ?? o.name} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <h3 className="display text-3xl">{o.name}</h3>
                    <p className="text-sm text-fg-muted">da {formatEuro(o.basePriceCents)} a notte</p>
                  </div>
                  <ArrowUpRight className="size-5 transition-transform duration-500 group-hover:rotate-45" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
