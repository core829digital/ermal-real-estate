"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, BedDouble, Users } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { formatEuro } from "@/lib/pricing";

export interface ShowcaseItem {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  guests: number;
  bedrooms: number;
  fromCents: number;
  photo: { src: string; alt: string };
}

/**
 * Vetrina delle residenze: su desktop la sezione si "blocca" e lo scroll
 * verticale diventa orizzontale (GSAP ScrollTrigger pin). Su mobile:
 * carosello nativo con snap, più naturale al tocco.
 */
export function ResidencesShowcase({ items }: { items: ShowcaseItem[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const tr = track.current;
    if (!el || !tr || prefersReducedMotion()) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const distance = () => tr.scrollWidth - window.innerWidth + 64;
      const tween = gsap.to(tr, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      // leggero parallax interno alle foto
      tr.querySelectorAll<HTMLElement>("[data-parallax]").forEach((img) => {
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: "none", scrollTrigger: { trigger: img, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="residenze" aria-labelledby="residenze-title" ref={wrap} className="relative overflow-hidden py-24 lg:flex lg:h-[100svh] lg:items-center lg:py-0">
      <div ref={track} className="flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 scrollbar-none sm:scroll-px-8 sm:px-8 lg:snap-none lg:gap-8 lg:overflow-visible lg:pl-[max(3.5rem,calc((100vw-1440px)/2+3.5rem))] lg:pr-16">
        <div className="flex w-[82vw] shrink-0 snap-start flex-col justify-between sm:w-[26rem] lg:w-[30rem] lg:py-10">
          <div>
            <p className="eyebrow">Le residenze</p>
            <h2 id="residenze-title" className="display mt-5 text-[3.4rem] sm:text-7xl">
              Sei case,
              <br />
              <em className="text-brand-fg">un solo orizzonte.</em>
            </h2>
            <p className="mt-6 max-w-sm leading-relaxed text-fg-muted">
              Dal casale con piscina per le famiglie alla suite romantica nella torre: ogni residenza è indipendente, arredata con materiali naturali e affacciata sulle colline.
            </p>
          </div>
          <Link href="/appartamenti" className="group mt-10 inline-flex items-center gap-3 text-sm font-semibold">
            <span className="grid size-12 place-items-center rounded-full bg-fg text-bg transition-transform duration-500 group-hover:rotate-45">
              <ArrowUpRight className="size-5" />
            </span>
            <span className="link-underline">Tutte le residenze e le disponibilità</span>
          </Link>
        </div>

        {items.map((a, i) => (
          <Link
            key={a.slug}
            href={`/appartamenti/${a.slug}`}
            className="group relative flex w-[82vw] shrink-0 snap-start flex-col sm:w-[24rem] lg:w-[29rem]"
          >
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-brand-mist">
              <div data-parallax className="absolute inset-[-8%]">
                <Image
                  src={a.photo.src}
                  alt={a.photo.alt}
                  fill
                  sizes="(min-width:1024px) 29rem, (min-width:640px) 24rem, 82vw"
                  className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
              <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-[0.68rem] font-semibold tracking-[0.14em] text-inchiostro uppercase backdrop-blur">
                {a.category}
              </span>
              <span className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/90 text-inchiostro opacity-0 backdrop-blur transition-all duration-500 group-hover:rotate-45 group-hover:opacity-100">
                <ArrowUpRight className="size-5" />
              </span>
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <p className="text-xs font-semibold tabular-nums opacity-80">0{i + 1} / 0{items.length}</p>
                <h3 className="display mt-2 text-4xl">{a.name}</h3>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4 px-1">
              <p className="line-clamp-1 text-sm text-fg-muted">{a.tagline}</p>
              <p className="shrink-0 text-sm">
                <span className="text-fg-subtle">da </span>
                <span className="font-semibold">{formatEuro(a.fromCents)}</span>
                <span className="text-fg-subtle"> /notte</span>
              </p>
            </div>
            <div className="mt-2 flex gap-4 px-1 text-xs text-fg-subtle">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" /> fino a {a.guests} ospiti
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="size-3.5" /> {a.bedrooms} {a.bedrooms === 1 ? "camera" : "camere"}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
