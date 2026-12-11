"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";
import { useLenis } from "@/components/motion/SmoothScroll";
import { cn } from "@/lib/utils";

/** Galleria a mosaico + lightbox accessibile (tastiera, swipe, focus). */
export function Gallery({ photos, name }: { photos: { src: string; alt: string }[]; name: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const lenis = useLenis();
  const open = index !== null;
  const go = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, go, lenis]);

  const tiles = photos.slice(0, 5);
  return (
    <>
      <div className="grid h-[58vh] min-h-[24rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[2rem] sm:gap-3">
        {tiles.map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => setIndex(i)}
            className={cn("group relative overflow-hidden bg-brand-mist", i === 0 ? "col-span-4 row-span-2 sm:col-span-2" : "hidden sm:block", tiles.length < 5 && i === tiles.length - 1 && "col-span-2")}
            aria-label={`Apri foto ${i + 1} di ${photos.length}: ${p.alt}`}
          >
            <Image src={p.src} alt={p.alt} fill priority={i === 0} sizes={i === 0 ? "(min-width:640px) 50vw, 100vw" : "25vw"} className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
            <span className="absolute inset-0 bg-black/0 transition-colors duration-500 group-hover:bg-black/10" />
          </button>
        ))}
      </div>
      <button type="button" onClick={() => setIndex(0)} className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-fg/5">
        <Grid2x2 className="size-4" /> Tutte le {photos.length} foto
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Galleria fotografica · ${name}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex flex-col bg-[#071016]/96 text-white backdrop-blur"
          >
            <div className="flex items-center justify-between px-5 py-4">
              <p className="text-sm tabular-nums text-white/70">
                {index! + 1} / {photos.length}
              </p>
              <button type="button" onClick={() => setIndex(null)} aria-label="Chiudi galleria" autoFocus className="grid size-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                <X className="size-5" />
              </button>
            </div>
            <div className="relative flex-1">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, info) => (info.offset.x < -60 ? go(1) : info.offset.x > 60 ? go(-1) : null)}
                  className="absolute inset-x-4 inset-y-0 sm:inset-x-20"
                >
                  <Image src={photos[index!]!.src} alt={photos[index!]!.alt} fill sizes="100vw" className="object-contain" quality={85} />
                </motion.div>
              </AnimatePresence>
              <button type="button" onClick={() => go(-1)} aria-label="Foto precedente" className="absolute top-1/2 left-3 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20 sm:grid">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Foto successiva" className="absolute top-1/2 right-3 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20 sm:grid">
                <ChevronRight className="size-5" />
              </button>
            </div>
            <p className="px-5 py-5 text-center text-sm text-white/70">{photos[index!]!.alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
