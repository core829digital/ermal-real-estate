"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { gsap, prefersReducedMotion, SplitText } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * Titolo che si rivela riga per riga (GSAP SplitText con maschera).
 * Il testo resta nel DOM: accessibile e indicizzabile.
 */
export function SplitReveal({
  as: Tag = "h2",
  children,
  className,
  delay = 0,
  immediate = false,
  stagger = 0.09,
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) {
      if (el) el.style.visibility = "visible";
      return;
    }
    let split: SplitText | null = null;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line-inner", autoSplit: true,
        onSplit(self) {
          gsap.set(el, { visibility: "visible" });
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.25,
            stagger,
            delay,
            ease: "expo.out",
            scrollTrigger: immediate ? undefined : { trigger: el, start: "top 88%", once: true },
          });
        },
      });
    }, el);
    return () => {
      split?.revert();
      ctx.revert();
    };
  }, [delay, immediate, stagger]);

  return (
    <Tag ref={ref} className={cn("[visibility:hidden]", className)}>
      {children}
    </Tag>
  );
}
