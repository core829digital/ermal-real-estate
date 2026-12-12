"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const frame = (v: number, h: number, radius: string) => `inset(${v}% ${h}% ${v}% ${h}% round ${radius})`;

/**
 * Riquadro che si apre dall'orizzonte: entrando nel viewport la foto parte da
 * una fascia sottile all'altezza della linea d'orizzonte e si allarga verso
 * l'alto e verso il basso, come la fascia panoramica dell'hero.
 * Gli elementi con `data-horizon-media` ricevono anche un lento zoom-out.
 * Con "riduci animazioni" resta semplicemente aperto.
 */
export function HorizonReveal({
  children,
  className,
  radius = "1.75rem",
  from = 44,
  side = 0,
  start = "top 92%",
  end = "top 40%",
}: {
  children: ReactNode;
  className?: string;
  radius?: string;
  /** Apertura iniziale, in % per lato: 44 = fascia alta il 12% del riquadro. */
  from?: number;
  /** Rientro laterale iniziale in %. */
  side?: number;
  start?: string;
  end?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { clipPath: frame(from, side, radius) }, { clipPath: frame(0, 0, radius), ease: "none", scrollTrigger: { trigger: el, start, end, scrub: 0.6 } });
      const media = el.querySelectorAll("[data-horizon-media]");
      if (media.length) gsap.fromTo(media, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, [from, side, radius, start, end]);
  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)} style={{ clipPath: frame(0, 0, radius) }}>
      {children}
    </div>
  );
}
