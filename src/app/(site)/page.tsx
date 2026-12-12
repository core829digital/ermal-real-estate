import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, KeyRound, MessageCircleHeart, ShoppingBasket } from "lucide-react";
import { BrandSymbol } from "@/components/brand/Logo";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { DayChapters } from "@/components/home/DayChapters";
import { Hero } from "@/components/home/Hero";
import { ParallaxImage } from "@/components/home/Parallax";
import { ResidencesShowcase } from "@/components/home/ResidencesShowcase";
import { HorizonReveal } from "@/components/motion/HorizonReveal";
import { FrameCorners } from "@/components/brand/FrameCorners";
import { NumberTicker } from "@/components/motion/NumberTicker";
import { Reveal } from "@/components/motion/Reveal";
import { ScrollWords } from "@/components/motion/ScrollWords";
import { Signature } from "@/components/motion/Signature";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { ButtonLink } from "@/components/ui/Button";
import { sortedPosts } from "@/content/posts";
import { listApartments } from "@/lib/data/apartments";
import { formatDateLong } from "@/lib/dates";
import { env } from "@/lib/env";
import { safeJsonLd } from "@/lib/security/sanitize";
import { site } from "@/lib/site";

/** Servizi della struttura (dati strutturati per i motori di ricerca). */
const AMENITIES = [
  "Panorama a 360°",
  "Piscina panoramica",
  "Prodotti dell’orto",
  "Cancellazione gratuita 14 giorni",
  "Residenze indipendenti",
  "E-bike incluse",
  "Pet friendly su richiesta",
  "Ricarica auto elettriche",
];

// Promesse di accoglienza: testi segnaposto da confermare con la struttura.
const PROMISES = [
  { icon: KeyRound, title: "Ti accogliamo noi", text: "All’arrivo trovi una persona ad aspettarti, non una cassetta delle chiavi." },
  { icon: ShoppingBasket, title: "Il cesto di benvenuto", text: "Pane, olio, vino e verdure dell’orto: la prima cena è già in casa." },
  { icon: MessageCircleHeart, title: "Sempre raggiungibili", text: "Un messaggio e ti rispondiamo, prima e durante il soggiorno." },
  { icon: CalendarCheck, title: "Cancellazione gratuita", text: "Fino a 14 giorni prima dell’arrivo, senza dover spiegare nulla." },
];

// Recensioni DI ESEMPIO per la bozza: vanno sostituite con recensioni reali e verificabili.
const SAMPLE_REVIEWS = [
  {
    quote: "Siamo arrivati tardi, con la pioggia. C’erano la luce accesa, il camino pronto e una torta sul tavolo. A casa, dal primo minuto.",
    who: "Giulia e Marco",
    from: "Milano · Casale Panorama",
  },
  {
    quote: "Il sole che entra dalla finestra della torre alle sette di mattina vale il viaggio. La pasta della domenica, anche di più.",
    who: "Anna",
    from: "Zurigo · La Torre del Sole",
  },
  {
    quote: "I bambini in piscina, noi in e-bike tra le vigne. Abbiamo già prenotato per la vendemmia di settembre.",
    who: "Famiglia Weber",
    from: "Monaco · L’Uliveto",
  },
];

export default async function HomePage() {
  const apartments = await listApartments();
  const posts = sortedPosts().slice(0, 3);
  const totalGuests = apartments.reduce((s, a) => s + a.guests, 0);
  const minPrice = Math.min(...apartments.map((a) => a.basePriceCents));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: site.name,
    description: site.description,
    url: env.siteUrl,
    image: `${env.siteUrl}/opengraph-image.png`,
    logo: `${env.siteUrl}/brand/logo-orizzontale-colori.svg`,
    email: site.contacts.email,
    address: { "@type": "PostalAddress", addressLocality: "Costallaia", addressRegion: "Toscana", addressCountry: "IT" },
    priceRange: `da ${Math.round(minPrice / 100)} € a notte`,
    checkinTime: "16:00",
    checkoutTime: "10:30",
    amenityFeature: AMENITIES.map((v) => ({ "@type": "LocationFeatureSpecification", name: v, value: true })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Hero />

      {/* Il benvenuto: la lettera dei padroni di casa */}
      <section aria-labelledby="benvenuto-title" className="container-x relative py-28 sm:py-40">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
          <div className="relative lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <FrameCorners />
              <HorizonReveal className="aspect-[4/5]">
                <ParallaxImage src="/images/tavola-degustazione.jpg" alt="Degustazione di vini e formaggi su un tavolo tra i filari" className="size-full" sizes="(min-width:1024px) 38vw, 90vw" />
              </HorizonReveal>
            </div>
            <div className="absolute -bottom-8 left-0 hidden w-[38%] sm:block lg:-left-6">
              <ParallaxImage
                src="/images/tavola-olio.jpg"
                alt="Olio extravergine nuovo versato sul pane"
                className="aspect-square rounded-full border-[6px] border-bg"
                speed={20}
                sizes="16vw"
              />
            </div>
            <span className="absolute top-10 -right-3 hidden rotate-6 rounded-full bg-accent px-4 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase shadow-lift sm:block dark:text-inchiostro">
              Fatto in casa
            </span>
          </div>

          <div className="lg:col-span-7 lg:pt-10 lg:pl-8">
            <p id="benvenuto-title" className="eyebrow">
              Il benvenuto
            </p>
            <ScrollWords
              className="display mt-6 text-[clamp(1.9rem,3.6vw,3.5rem)] leading-[1.1]"
              text="Ci piace pensare che una vacanza cominci sulla soglia: un profumo di pane, una luce accesa, qualcuno che ti aspetta. Abbiamo restaurato questo agriturismo perché tu possa sentirti a casa, con le colline di Costallaia come unico vicino."
            />
            <Signature name="La famiglia di Costanorama" role="I padroni di casa" className="mt-10" />

            <ul className="mt-14 grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2">
              {PROMISES.map((p, i) => (
                <Reveal as="li" key={p.title} delay={i * 0.08} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                    <p.icon className="size-5" strokeWidth={1.6} />
                  </span>
                  <span>
                    <span className="block font-semibold">{p.title}</span>
                    <span className="mt-1 block text-[0.95rem] leading-relaxed text-fg-muted">{p.text}</span>
                  </span>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>

        <dl className="mt-24 grid grid-cols-2 gap-y-10 border-y border-line py-10 sm:mt-32 lg:grid-cols-5 lg:items-end">
          {[
            { v: apartments.length, s: "", l: "Residenze indipendenti" },
            { v: totalGuests, s: "", l: "Ospiti al massimo" },
            { v: 360, s: "°", l: "Di panorama sulle colline" },
            { v: 14, s: " gg", l: "Cancellazione gratuita" },
          ].map((x) => (
            <div key={x.l}>
              <dt className="sr-only">{x.l}</dt>
              <dd>
                <NumberTicker value={x.v} suffix={x.s} className="display text-6xl tabular-nums sm:text-7xl" />
                <p className="mt-2 text-sm text-fg-muted">{x.l}</p>
              </dd>
            </div>
          ))}
          <div className="col-span-2 flex items-end gap-4 lg:col-span-1">
            <BrandSymbol className="h-14 w-auto shrink-0" />
            <p className="text-sm leading-relaxed text-fg-muted">
              <strong className="font-semibold text-fg">Costa</strong>llaia + pa<strong className="font-semibold text-fg">norama</strong>: il luogo e ciò che si vede da qui, in una sola parola.
            </p>
          </div>
        </dl>
      </section>

      <DayChapters />

      <ResidencesShowcase
        items={apartments.map((a) => ({
          slug: a.slug,
          name: a.name,
          category: a.category,
          tagline: a.tagline,
          guests: a.guests,
          bedrooms: a.bedrooms,
          fromCents: a.basePriceCents,
          photo: a.photos[0] ?? { src: "/images/casale-piscina.jpg", alt: a.name },
        }))}
      />

      {/* Chi è già stato qui */}
      <section aria-labelledby="ospiti-title" className="bg-bg-elev py-28 sm:py-36">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Gli ospiti</p>
              <SplitReveal className="display mt-5 max-w-3xl text-5xl sm:text-6xl">
                <span id="ospiti-title">
                  Si parte ospiti, <em className="text-accent">si torna amici.</em>
                </span>
              </SplitReveal>
            </div>
            <p className="inline-flex items-center gap-2 self-start rounded-full border border-dashed border-line-strong px-4 py-2 text-xs font-semibold tracking-[0.12em] text-fg-subtle uppercase md:self-end">
              Recensioni di esempio · bozza
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {SAMPLE_REVIEWS.map((r, i) => (
              <Reveal as="article" key={r.who} delay={i * 0.1} className="flex flex-col justify-between rounded-[1.75rem] border border-line bg-surface p-8 shadow-soft">
                <div>
                  <span aria-hidden className="block font-display text-7xl leading-[0.6] text-accent">
                    “
                  </span>
                  <p className="mt-4 font-display text-[1.45rem] leading-snug font-light">{r.quote}</p>
                </div>
                <p className="mt-8 border-t border-line pt-5 text-sm">
                  <span className="font-semibold">{r.who}</span>
                  <span className="block text-fg-subtle">{r.from}</span>
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Territorio */}
      <section id="territorio" aria-labelledby="territorio-title" className="container-x scroll-mt-24 py-28 sm:py-36">
        <div className="grid items-center gap-16 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-lg">
              <FrameCorners />
              <HorizonReveal className="aspect-[4/5]">
                <ParallaxImage src="/images/territorio-papaveri.jpg" alt="Campo di papaveri sulle colline toscane in primavera" className="size-full" sizes="(min-width:1024px) 45vw, 90vw" />
              </HorizonReveal>
            </div>
            <div className="absolute right-0 -bottom-10 z-20 hidden w-[46%] sm:block lg:-right-4">
              <ParallaxImage
                src="/images/territorio-borgo.jpg"
                alt="Vicolo in pietra di un borgo medievale"
                className="aspect-[4/3] rounded-[1.25rem] border-[6px] border-bg"
                speed={18}
                sizes="20vw"
              />
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="eyebrow">Territorio</p>
            <SplitReveal className="display mt-5 text-5xl sm:text-6xl">
              <span id="territorio-title">
                La Toscana che si visita <em className="text-accent">a piedi.</em>
              </span>
            </SplitReveal>
            <p className="mt-6 leading-relaxed text-fg-muted">
              Borghi di pietra, pievi romaniche, vigneti e città d’arte raggiungibili in giornata. All’arrivo ti consegniamo la nostra guida: itinerari, trattorie di fiducia e i mercati della settimana.
            </p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {["Borghi medievali e pievi romaniche", "Cantine e frantoi della zona", "Città d’arte in gita giornaliera", "Sentieri e strade bianche per e-bike"].map((t) => (
                <li key={t} className="group flex items-center justify-between py-4 text-[0.95rem]">
                  {t}
                  <ArrowUpRight className="size-4 text-accent transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Journal */}
      <section aria-labelledby="journal-title" className="container-x pt-10 pb-28 sm:pb-36">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Journal</p>
            <SplitReveal className="display mt-5 text-5xl sm:text-6xl">
              <span id="journal-title">
                Storie <em className="text-accent">di stagione</em>
              </span>
            </SplitReveal>
          </div>
          <ButtonLink href="/blog" variant="outline" size="md" arrow className="hidden sm:inline-flex">
            Tutti gli articoli
          </ButtonLink>
        </div>
        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {posts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.1} as="article">
              <Link href={`/blog/${p.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <Image
                    src={p.cover.src}
                    alt={p.cover.alt}
                    fill
                    sizes="(min-width:768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                </div>
                <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-accent uppercase">
                  {p.category} · {formatDateLong(p.date)}
                </p>
                <h3 className="display mt-3 text-3xl leading-tight transition-colors group-hover:text-accent">{p.title}</h3>
                <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-fg-muted">{p.excerpt}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Chiusura: la stessa fascia d'orizzonte dell'hero che si apre sull'intera scena */}
      <section aria-labelledby="cta-title" className="container-x pb-28 sm:pb-36">
        <div className="relative mx-auto max-w-6xl">
          <FrameCorners />
          <HorizonReveal className="aspect-[3/4] sm:aspect-[16/11] lg:aspect-[16/9]" from={36} side={6}>
            <div data-horizon-media className="absolute inset-0">
              <Image src="/images/casale-piscina-notte.jpg" alt="Il casale con la piscina illuminata, di sera" fill sizes="(min-width:1152px) 1152px, 100vw" className="object-cover" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-12 text-center text-white sm:pb-16">
              <BrandSymbol variant="mono" className="h-12 w-auto text-miele" />
              <h2 id="cta-title" className="display mt-6 text-[clamp(2.8rem,7vw,6.5rem)] leading-[0.92]">
                Il panorama è pronto.
                <br />
                <em className="text-miele">Ti aspettiamo.</em>
              </h2>
              <p className="mt-5 max-w-md leading-relaxed text-white/85">Scegli le date: la luce accesa e il pane in tavola li lasci a noi.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <ButtonLink href="/appartamenti" variant="light" size="lg" arrow>
                  Verifica le date
                </ButtonLink>
                <ButtonLink href="/contatti" variant="outline" size="lg" className="text-white">
                  Scrivici
                </ButtonLink>
              </div>
            </div>
          </HorizonReveal>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-8 sm:mt-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow">Newsletter</p>
            <p className="display mt-4 text-4xl sm:text-5xl">
              Le colline, <em className="text-accent">nella tua casella.</em>
            </p>
            <p className="mt-4 max-w-md leading-relaxed text-fg-muted">Aperture del calendario, offerte riservate agli iscritti e una storia di stagione al mese. Niente di più.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
