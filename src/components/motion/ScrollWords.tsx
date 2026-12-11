"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion, SplitText } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** Paragrafo manifesto: le parole si "accendono" seguendo lo scroll. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const split = SplitText.create(el, { type: "words" });
    const tween = gsap.fromTo(
      split.words,
      { opacity: 0.16 },
      { opacity: 1, ease: "none", stagger: 0.06, scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: 0.6 } }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      split.revert();
    };
  }, [text]);
  return (
    <p ref={ref} className={cn(className)}>
      {text}
    </p>
  );
}
