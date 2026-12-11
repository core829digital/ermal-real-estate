import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Bike, ChefHat, Grape, Sunrise, Waves, Wine } from "lucide-react";
import { Hero } from "@/components/home/Hero";
import { ParallaxImage } from "@/components/home/Parallax";
import { ResidencesShowcase } from "@/components/home/ResidencesShowcase";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { Marquee } from "@/components/motion/Marquee";
import { NumberTicker } from "@/components/motion/NumberTicker";
import { Reveal } from "@/components/motion/Reveal";
import { ScrollWords } from "@/components/motion/ScrollWords";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { BrandSymbol } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { sortedPosts } from "@/content/posts";
import { listApartments } from "@/lib/data/apartments";
import { formatDateLong } from "@/lib/dates";
import { safeJsonLd } from "@/lib/security/sanitize";
import { env } from "@/lib/env";
import { site } from "@/lib/site";

const EXPERIENCES = [
  { icon: Waves, title: "Piscina panoramica", text: "Acqua salata e lettini affacciati sulla valle, aperta da maggio a ottobre.", img: "/images/casale-piscina.jpg", alt: "Piscina a sfioro affacciata sulle colline", span: "md:col-span-2 md:row-span-2" },
  { icon: Wine, title: "Degustazioni in cantina", text: "I vini della collina, raccontati da chi li produce.", img: "/images/tavola-degustazione.jpg", alt: "Calici di vino rosso durante una degustazione", span: "" },
  { icon: ChefHat, title: "Cucina toscana", text: "Lezioni di pasta fresca e cene lunghe sotto la pergola.", img: "/images/tavola-pasta.jpg", alt: "Mani che preparano pasta fresca su una spianatoia", span: "" },
  { icon: Bike, title: "E-bike tra i filari", text: "Strade bianche, borghi e belvedere senza fatica.", img: "/images/territorio-campi.jpg", alt: "Campi ondulati e strade bianche in Toscana", span: "md:col-span-2" },
  { icon: Grape, title: "Vendemmia e olio nuovo", text: "In autunno si raccoglie insieme: uva a settembre, olive a novembre.", img: "/images/tavola-uva.jpg", alt: "Grappoli d’uva appena raccolti", span: "" },
  { icon: Sunrise, title: "Colazione in terrazza", text: "Prodotti dell’orto e del forno a legna, davanti all’alba.", img: "/images/tavola-fragole.jpg", alt: "Fragole fresche per la colazione", span: "" },
];

const VALUES = ["Panorama a 360°", "Piscina panoramica", "Prodotti dell’orto", "Cancellazione gratuita 14 giorni", "Residenze indipendenti", "E-bike incluse", "Pet friendly su richiesta", "Ricarica auto elettriche"];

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
    amenityFeature: VALUES.map((v) => ({ "@type": "LocationFeatureSpecification", name: v, value: true })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Hero />

      {/* Manifesto */}
      <section aria-labelledby="manifesto" className="container-x relative py-28 sm:py-40">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <p id="manifesto" className="eyebrow">Il nome</p>
            <p className="mt-5 max-w-[16rem] text-sm leading-relaxed text-fg-muted">
              <strong className="font-semibold text-fg">Costa</strong>llaia + pa<strong className="font-semibold text-fg">norama</strong>: il luogo e ciò che si vede da qui, in una sola parola.
            </p>
            <BrandSymbol className="mt-10 hidden h-28 w-auto lg:block" />
          </div>
          <div className="lg:col-span-9">
            <ScrollWords
              className="display text-[clamp(2.1rem,4.6vw,4.6rem)] leading-[1.04]"
              text="Abbiamo restaurato un antico agriturismo sulle colline di Costallaia con un’idea semplice: lasciare che sia il paesaggio a fare gli onori di casa. Pietra, legno, lino e luce. Tutto il resto è orizzonte."
            />
            <dl className="mt-20 grid grid-cols-2 gap-y-10 border-t border-line pt-10 sm:grid-cols-4">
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
            </dl>
          </div>
        </div>
      </section>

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

      <Marquee className="border-y border-line py-7" duration={48}>
        {VALUES.map((v) => (
          <span key={v} className="flex items-center gap-10 pr-10">
            <span className="display text-3xl whitespace-nowrap sm:text-4xl">{v}</span>
            <BrandSymbol variant="mono" className="h-6 w-auto text-brand" />
          </span>
        ))}
      </Marquee>

      {/* Esperienze */}
      <section id="esperienze" aria-labelledby="esperienze-title" className="container-x scroll-mt-24 py-28 sm:py-36">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Esperienze</p>
            <SplitReveal className="display mt-5 max-w-3xl text-5xl sm:text-7xl">
              Giornate lente, <em className="text-brand-fg">ricordi lunghi.</em>
            </SplitReveal>
          </div>
          <p className="max-w-sm leading-relaxed text-fg-muted">Tutto ciò che serve per rallentare è già qui. Il resto lo organizziamo noi, su richiesta, con le persone migliori del territorio.</p>
        </div>
        <div className="mt-14 grid auto-rows-[17rem] gap-4 md:grid-cols-4 md:auto-rows-[15rem]">
          {EXPERIENCES.map((x, i) => (
            <Reveal key={x.title} delay={(i % 3) * 0.08} className={x.span}>
              <SpotlightCard className="group h-full">
                <Image src={x.img} alt={x.alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 z-20 p-6 text-white">
                  <x.icon className="size-5 opacity-90" strokeWidth={1.6} />
                  <h3 className="display mt-3 text-3xl">{x.title}</h3>
                  <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/80">{x.text}</p>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Territorio */}
      <section id="territorio" aria-labelledby="territorio-title" className="scroll-mt-24 bg-brand-mist py-28 sm:py-36">
        <div className="container-x grid items-center gap-14 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <ParallaxImage src="/images/territorio-papaveri.jpg" alt="Campo di papaveri sulle colline toscane in primavera" className="aspect-[4/5] rounded-[2rem] sm:aspect-[5/4]" sizes="(min-width:1024px) 58vw, 100vw" />
            <div className="absolute -right-4 -bottom-10 hidden w-[42%] sm:block lg:-right-10">
              <ParallaxImage src="/images/territorio-borgo.jpg" alt="Vicolo in pietra di un borgo medievale" className="aspect-[3/4] rounded-[1.5rem] border-[6px] border-brand-mist" speed={18} sizes="25vw" />
            </div>
          </div>
          <div className="lg:col-span-5 lg:pl-8">
            <p className="eyebrow">Territorio</p>
            <SplitReveal className="display mt-5 text-5xl sm:text-6xl">
              <span id="territorio-title">Nel cuore della Toscana che si visita a piedi.</span>
            </SplitReveal>
            <p className="mt-6 leading-relaxed text-fg-muted">
              Borghi di pietra, pievi romaniche, vigneti e città d’arte raggiungibili in giornata. Ogni ospite riceve la nostra guida con itinerari, trattorie di fiducia e mercati della settimana.
            </p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {["Borghi medievali e pievi romaniche", "Cantine e frantoi della zona", "Città d’arte in gita giornaliera", "Sentieri e strade bianche per e-bike"].map((t) => (
                <li key={t} className="flex items-center justify-between py-4 text-[0.95rem]">
                  {t}
                  <ArrowUpRight className="size-4 text-brand-fg" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Journal */}
      <section aria-labelledby="journal-title" className="container-x py-28 sm:py-36">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Journal</p>
            <SplitReveal className="display mt-5 text-5xl sm:text-6xl">
              <span id="journal-title">Storie di stagione</span>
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
                  <Image src={p.cover.src} alt={p.cover.alt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
                </div>
                <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-brand-fg uppercase">
                  {p.category} · {formatDateLong(p.date)}
                </p>
                <h3 className="display mt-3 text-3xl leading-tight transition-colors group-hover:text-brand-fg">{p.title}</h3>
                <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-fg-muted">{p.excerpt}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Newsletter + CTA */}
      <section aria-labelledby="newsletter-title" className="container-x pb-28 sm:pb-36">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-cipresso px-6 py-16 text-[#EAF1F4] sm:px-14 sm:py-20 dark:bg-surface">
          <BrandSymbol variant="mono" className="pointer-events-none absolute -right-10 -bottom-16 h-[26rem] w-auto text-white/[0.06]" />
          <div className="relative grid gap-12 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="eyebrow !text-azzurro">Newsletter</p>
              <h2 id="newsletter-title" className="display mt-5 text-5xl sm:text-6xl">
                Le colline, <em className="text-azzurro">nella tua casella.</em>
              </h2>
              <p className="mt-5 max-w-md leading-relaxed text-[#A8BAC3]">Aperture del calendario, offerte riservate agli iscritti e una storia di stagione al mese.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/appartamenti" variant="brand" size="lg" arrow>
                  Prenota il soggiorno
                </ButtonLink>
              </div>
            </div>
            <div className="lg:pl-10">
              <NewsletterForm tone="inverse" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
