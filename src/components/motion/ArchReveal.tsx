"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const OPEN = "inset(0% 0% 0% 0% round 999px 999px 28px 28px)";

/**
 * Riquadro ad arco (la forma del marchio) che si allarga entrando nel viewport:
 * la stessa "soglia" dell'hero, ripresa in chiusura di pagina.
 */
export function ArchReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: "inset(10% 16% 0% 16% round 999px 999px 28px 28px)" },
        { clipPath: OPEN, ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 25%", scrub: 0.6 } },
      );
      gsap.fromTo(el.querySelectorAll("[data-arch-media]"), { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)} style={{ clipPath: OPEN }}>
      {children}
    </div>
  );
}
