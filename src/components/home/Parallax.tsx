"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** Immagine con parallax verticale legato allo scroll. */
export function ParallaxImage({ src, alt, className, speed = 12, sizes = "100vw", priority }: { src: string; alt: string; className?: string; speed?: number; sizes?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current || !inner.current || prefersReducedMotion()) return;
    const t = gsap.fromTo(inner.current, { yPercent: -speed }, { yPercent: speed, ease: "none", scrollTrigger: { trigger: box.current, start: "top bottom", end: "bottom top", scrub: true } });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
    };
  }, [speed]);
  return (
    <div ref={box} className={cn("relative overflow-hidden", className)}>
      <div ref={inner} className="absolute inset-x-0 -inset-y-[18%]">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    </div>
  );
}
