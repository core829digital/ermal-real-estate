"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { HeroFallback } from "@/components/home/HeroFallback";
import { QuickSearch } from "@/components/home/QuickSearch";
import { SplitReveal } from "@/components/motion/SplitReveal";
import type { HeroSceneState } from "@/components/three/HeroScene";
import { useResolvedTheme } from "@/components/theme/useTheme";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { site } from "@/lib/site";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false, loading: () => null });

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const state = useRef<HeroSceneState>({ progress: 0, pointer: { x: 0, y: 0 } });
  const theme = useResolvedTheme();
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capacità del browser, nota solo lato client
    setWebgl(supportsWebGL());
    const t = window.setTimeout(() => setReady(true), 120);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    // render WebGL solo quando l'hero è visibile (batteria e GPU ringraziano)
    const io = new IntersectionObserver(([e]) => setActive(Boolean(e?.isIntersecting)), { rootMargin: "100px" });
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      state.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: reduce ? false : 0.8,
        onUpdate: (st) => (state.current.progress = reduce ? 0 : st.progress),
      });
      if (!reduce && overlay.current) {
        gsap.to(overlay.current, {
          opacity: 0,
          y: -80,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: () => `+=${window.innerHeight * 0.55}`, scrub: true, invalidateOnRefresh: true },
        });
      }
      if (!reduce && fade.current) {
        gsap.fromTo(
          fade.current,
          { opacity: 0 },
          { opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: () => `bottom-=${window.innerHeight * 0.55} bottom`, end: "bottom bottom", scrub: true, invalidateOnRefresh: true } }
        );
      }
    }, el);
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      ctx.revert();
    };
  }, []);

  return (
    <section ref={section} aria-label="Benvenuti" className="relative h-[185svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0">
          <HeroFallback />
          {webgl && ready && (
            <div className="absolute inset-0 animate-[fadeIn_1.4s_ease-out_both]">
              <HeroScene dark={theme === "dark"} state={state} active={active} />
            </div>
          )}
        </div>
        {/* velature per la leggibilità del testo e per il raccordo con la sezione successiva */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-bg/70 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_52%_38%_at_50%_52%,var(--bg)_0%,transparent_100%)] opacity-60" />
        <div ref={fade} className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-2/3 bg-gradient-to-t from-bg via-bg/80 to-transparent opacity-0" />

        <div ref={overlay} className="relative z-10 flex h-full flex-col">
          <div className="container-x flex flex-1 flex-col items-center justify-center pt-24 text-center">
            <p className="eyebrow animate-[fadeUp_1s_0.2s_cubic-bezier(0.16,1,0.3,1)_both]">
              {site.descriptor} · Costallaia, Toscana
            </p>
            <SplitReveal as="h1" immediate delay={0.25} className="display mt-6 text-[clamp(3.6rem,11vw,10.5rem)] leading-[0.88]">
              A perdita <em className="text-brand-fg">d’occhio.</em>
            </SplitReveal>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg animate-[fadeUp_1s_0.7s_cubic-bezier(0.16,1,0.3,1)_both]">
              Residenze di campagna, un casale con piscina e suite tra gli ulivi. Sulle colline di Costallaia, dove il panorama non finisce mai.
            </p>
          </div>
          <div className="container-x pb-8 sm:pb-10 animate-[fadeUp_1s_0.9s_cubic-bezier(0.16,1,0.3,1)_both]">
            <QuickSearch />
          </div>
        </div>

        <div className="pointer-events-none absolute right-6 bottom-8 z-10 hidden flex-col items-center gap-3 text-[0.65rem] font-semibold tracking-[0.3em] text-fg-muted uppercase lg:flex">
          <span className="[writing-mode:vertical-rl]">Scorri</span>
          <span className="relative h-14 w-px overflow-hidden bg-fg/15">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollCue_2.2s_cubic-bezier(0.76,0,0.24,1)_infinite] bg-fg" />
          </span>
        </div>
      </div>
    </section>
  );
}
