"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { QuickSearch } from "@/components/home/QuickSearch";
import type { HeroLightState } from "@/components/three/HeroLight";
import { useResolvedTheme } from "@/components/theme/useTheme";
import { visit } from "@/lib/first-visit";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

const HeroLight = dynamic(() => import("@/components/three/HeroLight"), {
  ssr: false,
  loading: () => null,
});

const PHOTO = "/images/toscana-tramonto.jpg";
const PHOTO_ALT = "Strada bianca tra i cipressi che sale verso un casale, sulle colline toscane al tramonto";

/* ---------- valori noti solo nel browser, senza mismatch di idratazione ---------- */
const never = () => () => {};

function greetingFor(hour: number) {
  if (hour >= 5 && hour < 12) return "Buongiorno";
  if (hour >= 12 && hour < 18) return "Buon pomeriggio";
  return "Buonasera";
}

let webglCache: boolean | undefined;
function supportsWebGL() {
  if (webglCache === undefined) {
    try {
      const c = document.createElement("canvas");
      webglCache = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
}

/**
 * Hero "La soglia".
 * Si arriva davanti a un muro di calce scaldato dalla luce: al centro un vano
 * ad arco lascia vedere le colline. Scorrendo si varca la soglia: l'arco si
 * allarga fino a diventare tutto lo schermo, il saluto si apre ai lati e il
 * paesaggio scivola dall'ora dorata all'ora blu (RAL 5024 / ciano).
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const state = useRef<HeroLightState>({
    progress: 0,
    pointer: { x: 0, y: 0 },
  });
  const theme = useResolvedTheme();
  const greeting = useSyncExternalStore(
    never,
    () => greetingFor(new Date().getHours()),
    () => null,
  );
  const webgl = useSyncExternalStore(never, supportsWebGL, () => false);
  const [glSrc, setGlSrc] = useState<string | null>(null);
  const [lit, setLit] = useState(false);
  const [active, setActive] = useState(true);
  // primo ingresso: l'intro aspetta che la soglia d'ingresso si apra
  const [introDelay] = useState(() => (visit.first ? "1s" : "0.3s"));

  useEffect(() => {
    if (!webgl || prefersReducedMotion()) return;
    // la scena WebGL arriva dopo l'intro: prima conta la foto (LCP)
    const t = window.setTimeout(() => {
      const w = window.innerWidth * Math.min(window.devicePixelRatio, 1.5) > 1300 ? 1920 : 1080;
      setGlSrc(`/_next/image?url=${encodeURIComponent(PHOTO)}&w=${w}&q=75`);
    }, 1400);
    return () => window.clearTimeout(t);
  }, [webgl]);

  useEffect(() => {
    const el = section.current;
    const st = stage.current;
    if (!el || !st) return;
    const io = new IntersectionObserver(([e]) => setActive(Boolean(e?.isIntersecting)), { rootMargin: "120px" });
    io.observe(el);
    if (prefersReducedMotion()) return () => io.disconnect();

    const onMove = (e: PointerEvent) => {
      state.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const q = gsap.utils.selector(st);
    const second = q("[data-stage2]")[0] as HTMLElement | undefined;
    if (second) second.inert = true;

    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 1024px)", narrow: "(max-width: 1023.98px)" }, (ctx) => {
      const { wide } = ctx.conditions as { wide: boolean };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.9,
          onUpdate: (s) => {
            state.current.progress = s.progress;
            if (second) second.inert = Number(gsap.getProperty(second, "opacity")) < 0.4;
          },
        },
      });
      // 1 · si varca la soglia
      tl.to(st, { "--open": 1, ease: "power2.inOut", duration: 0.46 }, 0.04);
      tl.to(q("[data-s1-fade]"), { autoAlpha: 0, y: -24, duration: 0.14, ease: "power1.in" }, 0);
      tl.to(q("[data-frame]"), { opacity: 0, duration: 0.07 }, 0.03);
      tl.to(q("[data-ornament]"), { opacity: 0, duration: 0.24 }, 0.16);
      if (wide) {
        tl.to(
          q("[data-word='l']"),
          {
            x: () => -window.innerWidth * 0.34,
            opacity: 0,
            duration: 0.34,
            ease: "power2.in",
          },
          0.03,
        );
        tl.to(
          q("[data-word='r']"),
          {
            x: () => window.innerWidth * 0.34,
            opacity: 0,
            duration: 0.34,
            ease: "power2.in",
          },
          0.03,
        );
      } else {
        tl.to(
          q("[data-word]"),
          {
            y: () => -window.innerHeight * 0.14,
            opacity: 0,
            duration: 0.26,
            stagger: 0.03,
            ease: "power2.in",
          },
          0.02,
        );
      }
      // 2 · il paesaggio e la ricerca
      tl.fromTo(q("[data-stage2-shade]"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.42);
      tl.fromTo(q("[data-stage2]"), { opacity: 0, y: 56 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.47);
      // 3 · raccordo con la sezione successiva
      tl.to(q("[data-stage2]"), { y: -48, opacity: 0, duration: 0.16, ease: "power1.in" }, 0.84);
      tl.fromTo(q("[data-outro]"), { opacity: 0 }, { opacity: 1, duration: 0.16 }, 0.84);
    });

    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      mm.revert();
      if (second) second.inert = false;
    };
  }, []);

  const dark = theme === "dark";

  return (
    <section ref={section} aria-labelledby="hero-title" className="relative h-[290svh] motion-reduce:h-[100svh]">
      <div ref={stage} className="hero-stage sticky top-0 h-[100svh] overflow-hidden bg-bg" style={{ "--intro-delay": introDelay } as CSSProperties}>
        {/* Muro: luce calda che filtra dal vano + pavimento */}
        <div data-ornament aria-hidden className="absolute inset-0 motion-reduce:hidden">
          <div className="hero-intro hero-glow absolute inset-0 animate-[fadeIn_2.2s_ease-out]" />
          <div className="hero-floor absolute inset-x-0 bottom-0 h-[var(--ab)] border-t border-line-strong/70" />
          <div className="hero-intro hero-spill animate-[fadeIn_2.6s_ease-out]" />
        </div>

        {/* 1 · Il saluto */}
        <div className="absolute inset-x-0 bottom-[calc(var(--ab)+var(--ah)+2.6rem)] flex flex-col items-center px-5 text-center motion-reduce:opacity-0 lg:inset-0 lg:block lg:p-0">
          <p data-s1-fade className="eyebrow lg:absolute lg:inset-x-0 lg:bottom-[calc(var(--ab)+var(--ah)+3.4rem)]">
            <span className="hero-intro block animate-[fadeUp_1.2s_cubic-bezier(0.16,1,0.3,1)]">
              {greeting ?? "Residenze di campagna"}
              <span className="hidden text-accent sm:inline"> · </span>
              <span className="block sm:inline">Costallaia, Toscana</span>
            </span>
          </p>
          <h1 id="hero-title" className="display mt-4 text-[clamp(3.1rem,15.5vw,5.2rem)] leading-[0.95] lg:mt-0 lg:text-[clamp(4.2rem,6.9vw,8.4rem)]">
            <span data-word="l" className="block lg:absolute lg:right-[calc(50%+var(--aw)/2+3vw)] lg:bottom-[calc(var(--ab)+var(--ah)*0.36)]">
              <span className="block overflow-hidden px-[0.06em] pb-[0.1em]">
                <span className="hero-intro block animate-[heroRise_1.5s_cubic-bezier(0.16,1,0.3,1)]">Benvenuti</span>
              </span>
            </span>
            <span data-word="r" className="block lg:absolute lg:left-[calc(50%+var(--aw)/2+3vw)] lg:bottom-[calc(var(--ab)+var(--ah)*0.36)]">
              <span className="block overflow-hidden px-[0.06em] pb-[0.1em]">
                <span className="hero-intro block animate-[heroRise_1.5s_cubic-bezier(0.16,1,0.3,1)]" style={{ animationDelay: "calc(var(--intro-delay) + 0.12s)" }}>
                  a <em className="text-accent">casa.</em>
                </span>
              </span>
            </span>
            <span className="sr-only"> — Costanorama, residenze di campagna a Costallaia, in Toscana</span>
          </h1>
        </div>

        {/* Il vano: il paesaggio vive dentro un arco che si allarga con lo scroll */}
        <div className="hero-window absolute inset-0 bg-valle">
          <div className="hero-photo absolute inset-0">
            <div className="hero-intro absolute inset-0 animate-[heroSettle_2.8s_cubic-bezier(0.16,1,0.3,1)]">
              <Image
                src={PHOTO}
                alt={PHOTO_ALT}
                fill
                priority
                sizes="100vw"
                quality={75}
                className={dark ? "object-cover object-[48%_56%] brightness-[0.62] saturate-[0.75]" : "object-cover object-[48%_56%]"}
              />
            </div>
          </div>
          {glSrc && (
            <div className={`hero-photo-gl absolute inset-0 transition-opacity duration-[1600ms] ease-out ${lit ? "opacity-100" : "opacity-0"}`}>
              <HeroLight src={glSrc} state={state} active={active} dark={dark} onReady={() => setLit(true)} />
            </div>
          )}
          {/* aprire la porta su un pomeriggio di sole: la luce abbaglia, poi l'occhio si abitua */}
          <div
            aria-hidden
            className="hero-intro absolute inset-0 animate-[heroBloom_2.6s_cubic-bezier(0.3,0,0.2,1)] bg-[#fff2dc] dark:bg-[#ffc983] motion-reduce:hidden"
          />
          <div data-stage2-shade aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/25 opacity-0 motion-reduce:opacity-100" />
        </div>

        {/* Spessore del muro e cornice in pietra */}
        <div data-frame aria-hidden className="motion-reduce:hidden">
          <div className="hero-arch hero-reveal" />
          <div className="hero-arch hero-intro box-content border border-b-0 border-line-strong px-[0.9rem] pt-[0.9rem] animate-[heroDraw_1.6s_cubic-bezier(0.16,1,0.3,1)]" />
          <div
            className="hero-arch hero-intro box-content border border-b-0 border-line-strong/50 px-[1.5rem] pt-[1.5rem] animate-[heroDraw_1.9s_cubic-bezier(0.16,1,0.3,1)]"
            style={{ animationDelay: "calc(var(--intro-delay) + 0.12s)" }}
          />
        </div>

        <div data-s1-fade aria-hidden className="absolute bottom-[calc(var(--ab)/2)] left-1/2 -translate-x-1/2 translate-y-1/2 motion-reduce:hidden">
          <div
            className="hero-intro flex animate-[fadeIn_1.4s_ease-out] items-center gap-3 text-[0.66rem] font-semibold tracking-[0.3em] whitespace-nowrap text-fg-muted uppercase"
            style={{ animationDelay: "calc(var(--intro-delay) + 0.9s)" }}
          >
            <span className="relative h-px w-10 overflow-hidden bg-fg/15">
              <span className="absolute inset-y-0 left-0 w-1/2 animate-[scrollCueX_2.4s_cubic-bezier(0.76,0,0.24,1)_infinite] bg-accent" />
            </span>
            Varca la soglia
            <span className="relative h-px w-10 overflow-hidden bg-fg/15">
              <span className="absolute inset-y-0 left-0 w-1/2 animate-[scrollCueX_2.4s_cubic-bezier(0.76,0,0.24,1)_infinite] bg-accent" />
            </span>
          </div>
        </div>

        {/* 2 · Dentro il paesaggio */}
        <div data-stage2 className="absolute inset-0 flex flex-col justify-end opacity-0 motion-reduce:opacity-100">
          <div className="container-x pb-[max(1.5rem,4svh)] text-center text-white">
            <p className="text-[0.72rem] font-semibold tracking-[0.28em] text-white/80 uppercase">Sei residenze · un solo orizzonte</p>
            <p className="display mt-4 text-[clamp(3rem,10vw,9rem)] leading-[0.9] [text-shadow:0_2px_40px_rgb(0_0_0/0.25)]">
              A perdita <em className="text-miele">d’occhio.</em>
            </p>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Un casale con piscina, suite e case indipendenti tra ulivi e cipressi. Scegli le date: al resto pensiamo noi.
            </p>
            <QuickSearch className="mt-8 text-left sm:mt-10" />
          </div>
        </div>

        <div data-outro aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-bg via-bg/85 to-transparent opacity-0" />
      </div>
    </section>
  );
}
