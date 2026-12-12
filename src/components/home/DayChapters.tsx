"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { FrameCorners } from "@/components/brand/FrameCorners";
import { Reveal } from "@/components/motion/Reveal";
import { useResolvedTheme } from "@/components/theme/useTheme";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface Chapter {
  time: string;
  title: string;
  text: string;
  img: string;
  alt: string;
  /** colore della luce in quell'ora: tema chiaro / tema scuro */
  light: string;
  dark: string;
  night?: boolean;
}

const CHAPTERS: Chapter[] = [
  {
    time: "07:00",
    title: "Colazione in terrazza",
    text: "Pane del forno a legna, marmellate di casa e frutta dell’orto. Il caffè lo portiamo noi: la vista è già servita.",
    img: "/images/tavola-fragole.jpg",
    alt: "Fragole fresche e colazione all’aperto",
    light: "#f6e4d4",
    dark: "#1c1a18",
  },
  {
    time: "10:30",
    title: "Un tuffo sulla valle",
    text: "Acqua salata e lettini all’ombra degli ulivi, da maggio a ottobre. L’orizzonte comincia dove finisce la piscina.",
    img: "/images/casale-piscina.jpg",
    alt: "Piscina affacciata sulle colline toscane",
    light: "#dcefef",
    dark: "#0f2227",
  },
  {
    time: "13:00",
    title: "Pranzo senza orologio",
    text: "Una lezione di pasta fresca con la nostra cuoca o un tagliere sotto la pergola. Qui il tempo si misura in portate.",
    img: "/images/tavola-pasta.jpg",
    alt: "Mani che preparano pasta fresca su una spianatoia",
    light: "#f3e2bd",
    dark: "#221d12",
  },
  {
    time: "17:30",
    title: "Tra i filari",
    text: "In e-bike sulle strade bianche fino alle cantine della collina. A settembre si vendemmia insieme, a novembre si fa l’olio nuovo.",
    img: "/images/territorio-vigneto.jpg",
    alt: "Filari di vigneto sulle colline al pomeriggio",
    light: "#ead6c0",
    dark: "#1f1913",
  },
  {
    time: "19:45",
    title: "L’ora del calice",
    text: "Il sole scende dietro i cipressi e la pietra si fa rosa. È il momento di un rosso della zona, seduti sul muretto.",
    img: "/images/tavola-brindisi.jpg",
    alt: "Brindisi con calici di vino al tramonto",
    light: "#ebbd98",
    dark: "#2b1a12",
  },
  {
    time: "22:30",
    title: "Sotto le stelle",
    text: "La piscina illuminata, il silenzio della campagna, un cielo che in città non si vede. Domani, tutto da capo.",
    img: "/images/casale-piscina-notte.jpg",
    alt: "Piscina illuminata di notte davanti al casale",
    light: "#0e1e26",
    dark: "#071015",
    night: true,
  },
];

const INK = "#10222c";
const WARM_WHITE = "#f1e9dc";
// percorso del sole: scorre sulla linea d'orizzonte da est (alba) a ovest (notte)
const SUN_PATH = "M14 95H194";
// tacche del righello: una ogni ora di luce, più lunga ogni tre
const TICKS = Array.from({ length: 13 }, (_, i) => ({ x: 14 + i * 15, long: i % 3 === 0 }));

/**
 * "Una giornata a Costanorama": su desktop la sezione resta ferma e lo
 * scroll fa scorrere le ore. Cambia la luce (colore di fondo), l'orologio
 * rotola, il sole scorre sulla linea d'orizzonte e ogni foto si apre dall'orizzonte
 * dentro una cornice panoramica (lo stesso linguaggio dell'hero).
 * Su mobile e con "riduci animazioni": capitoli in colonna.
 */
export function DayChapters() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const theme = useResolvedTheme();

  useEffect(() => {
    const el = root.current;
    const st = stage.current;
    if (!el || !st || prefersReducedMotion()) return;
    const dark = theme === "dark";
    const q = gsap.utils.selector(st);
    const n = CHAPTERS.length;
    const arc = st.querySelector<SVGPathElement>("[data-sun-path]");
    const sun = st.querySelector<SVGCircleElement>("[data-sun]");
    const arcLen = arc?.getTotalLength() ?? 0;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onUpdate: (s) => {
            if (!arc || !sun) return;
            const p = arc.getPointAtLength(arcLen * Math.min(1, s.progress * 1.08));
            sun.setAttribute("cx", String(p.x));
            sun.setAttribute("cy", String(p.y));
          },
        },
      });
      gsap.set(q("[data-clock]").slice(1), { yPercent: 100, visibility: "visible" });
      CHAPTERS.forEach((c, i) => {
        const fg = c.night || dark ? WARM_WHITE : INK;
        if (i === 0) {
          gsap.set(st, { backgroundColor: dark ? c.dark : c.light, color: fg });
          return;
        }
        const at = i - 0.45;
        tl.to(st, { backgroundColor: dark ? c.dark : c.light, color: fg, duration: 0.45 }, at);
        tl.fromTo(q(`[data-photo='${i}']`), { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power2.inOut" }, at);
        tl.fromTo(q(`[data-photo='${i}'] img`), { scale: 1.18 }, { scale: 1, duration: 0.7, ease: "power2.out" }, at);
        tl.to(q(`[data-copy='${i - 1}']`), { yPercent: -40, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, at);
        tl.fromTo(q(`[data-copy='${i}']`), { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.25, ease: "power2.out" }, at + 0.2);
        tl.to(q(`[data-clock='${i - 1}']`), { yPercent: -100, duration: 0.3, ease: "power3.inOut" }, at + 0.05);
        tl.fromTo(q(`[data-clock='${i}']`), { yPercent: 100 }, { yPercent: 0, duration: 0.3, ease: "power3.inOut" }, at + 0.05);
        tl.to(q("[data-sun]"), { attr: { fill: c.night ? "#bbe8ed" : "#e8b46a" }, duration: 0.3 }, at);
        tl.to(q("[data-progress]"), { scaleX: (i + 1) / n, duration: 0.45 }, at);
      });
      tl.to({}, { duration: 0.55 });
    });
    return () => mm.revert();
  }, [theme]);

  return (
    <section id="esperienze" ref={root} aria-labelledby="giornata-title" className="relative lg:h-[620svh] lg:motion-reduce:h-auto">
      <h2 id="giornata-title" className="sr-only">
        Una giornata a Costanorama: dall’alba alle stelle
      </h2>
      {/* Desktop: la giornata scorre in una scena ferma */}
      <div ref={stage} className="sticky top-0 hidden h-[100svh] overflow-hidden bg-[#f6e4d4] text-inchiostro lg:block lg:motion-reduce:hidden dark:bg-[#1c1a18] dark:text-[#f1e9dc]">
        <div className="container-x grid h-full grid-cols-12 items-center gap-10 pt-16">
          <div className="col-span-5 flex h-[min(72svh,44rem)] flex-col justify-between">
            <div>
              <p className="text-[0.72rem] font-semibold tracking-[0.28em] uppercase opacity-70">Una giornata a Costanorama</p>
              <div className="mt-6 flex items-end gap-6">
                <span className="relative block h-[0.95em] overflow-hidden font-display text-[clamp(4.5rem,8vw,8rem)] leading-none font-light tabular-nums" aria-hidden>
                  {CHAPTERS.map((c, i) => (
                    <span key={c.time} data-clock={i} className={cn("absolute inset-0 block", i > 0 && "invisible")}>
                      {c.time}
                    </span>
                  ))}
                  <span className="invisible block">00:00</span>
                </span>
                <svg viewBox="0 0 208 112" className="mb-3 w-28 shrink-0 overflow-visible" aria-hidden>
                  <path data-sun-path d={SUN_PATH} fill="none" stroke="none" />
                  <line x1="0" y1="104" x2="208" y2="104" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
                  {TICKS.map((t) => (
                    <line key={t.x} x1={t.x} y1="104" x2={t.x} y2={t.long ? 112 : 108} stroke="currentColor" strokeOpacity={t.long ? 0.45 : 0.25} strokeWidth="1" />
                  ))}
                  <circle data-sun cx="14" cy="95" r="8" fill="#e8b46a" />
                </svg>
              </div>
            </div>
            <div className="relative min-h-[16rem]">
              {CHAPTERS.map((c, i) => (
                <div key={c.time} data-copy={i} className={cn("absolute inset-x-0 bottom-0", i > 0 && "invisible opacity-0")}>
                  <h3 className="display text-[clamp(2.6rem,4.4vw,4.6rem)]">{c.title}</h3>
                  <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed opacity-80">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="h-px w-full bg-current/15">
              <div data-progress className="h-full origin-left bg-current/70" style={{ transform: `scaleX(${1 / CHAPTERS.length})` }} />
            </div>
          </div>
          <div className="col-span-6 col-start-7 flex justify-center">
            <div className="relative aspect-[4/5] h-[min(76svh,46rem)]">
              <FrameCorners tone="current" />
              <div className="relative size-full overflow-hidden rounded-[1.75rem] shadow-lift">
                {CHAPTERS.map((c, i) => (
                  <div key={c.img} data-photo={i} className="absolute inset-0 overflow-hidden" style={i > 0 ? { clipPath: "inset(50% 0% 50% 0%)" } : undefined}>
                    <Image src={c.img} alt={c.alt} fill sizes="40vw" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: capitoli in colonna, ognuno con la sua luce */}
      <div className="lg:hidden lg:motion-reduce:block">
        <div className="container-x pt-24 pb-6">
          <p className="eyebrow">Una giornata a Costanorama</p>
          <p className="display mt-5 text-5xl">
            Dall’alba alle stelle, <em className="text-accent">senza fretta.</em>
          </p>
        </div>
        {CHAPTERS.map((c) => (
          <article
            key={c.time}
            className={cn("bg-[var(--hour)] py-14 dark:bg-[var(--hour-dark)]", c.night ? "text-[#f1e9dc]" : "text-inchiostro dark:text-[#f1e9dc]")}
            style={{ "--hour": c.light, "--hour-dark": c.dark } as CSSProperties}
          >
            <div className="container-x">
              <Reveal className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[1.5rem]">
                <Image src={c.img} alt={c.alt} fill sizes="90vw" className="object-cover" />
              </Reveal>
              <p className="mt-8 font-display text-5xl font-light tabular-nums">{c.time}</p>
              <h3 className="display mt-3 text-4xl">{c.title}</h3>
              <p className="mt-3 leading-relaxed opacity-80">{c.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
