import { cn } from "@/lib/utils";
import { MONOGRAM, MONOGRAM_SMALL, WORDMARK } from "./marks.generated";

/**
 * Marchio Costanorama.
 * Simbolo: monogramma calligrafico C + N, il punto in cui i due nomi si fondono
 * (COSTA|NORAMA). La C abbraccia come la costa; le aste della N disegnano due
 * colline e nella loro valle tramonta il sole Miele.
 * Geometria generata da scripts/brand/build.mjs: identica al brand kit.
 *
 * Varianti:
 * - "auto"  (predefinita) segue il tema: C nel colore del testo, N in --brand-fg
 *            (RAL 5024 profondo di giorno, ciano di notte), sole Miele;
 * - "night" tinte fisse per fondi scuri, indipendenti dal tema;
 * - "mono"  una sola tinta (currentColor).
 */
type Variant = "auto" | "night" | "mono";

const TONES: Record<Variant, { c: string; n: string; sun: string }> = {
  auto: { c: "currentColor", n: "var(--brand-fg)", sun: "var(--miele)" },
  night: { c: "#F4ECDF", n: "#BBE8ED", sun: "#E8B46A" },
  mono: { c: "currentColor", n: "currentColor", sun: "currentColor" },
};

export function BrandSymbol({
  className,
  variant = "auto",
  small = false,
  title,
}: {
  className?: string;
  variant?: Variant;
  /** Taglio pesante, per resa sotto i 48 px. */
  small?: boolean;
  title?: string;
}) {
  const m = small ? MONOGRAM_SMALL : MONOGRAM;
  const t = TONES[variant];
  return (
    <svg
      viewBox={`0 0 ${m.w} ${m.h}`}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d={m.c} fill={t.c} />
      <path d={m.n} fill={t.n} />
      <circle cx={m.sun.cx} cy={m.sun.cy} r={m.sun.r} fill={t.sun} />
    </svg>
  );
}

/** COSTANORAMA in tracciati vettoriali (Fraunces Wordmark, tracking 0.16 em). */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${WORDMARK.w} ${WORDMARK.h}`} className={className} aria-hidden>
      <path d={WORDMARK.d} fill="currentColor" />
    </svg>
  );
}

/** Logo orizzontale: monogramma + COSTANORAMA, colori adattivi al tema. */
export function Logo({ className, descriptor = false, symbolClassName }: { className?: string; descriptor?: boolean; symbolClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <BrandSymbol small className={cn("h-9 w-auto shrink-0", symbolClassName)} />
      <span className="flex flex-col items-stretch gap-1.5">
        <Wordmark className="h-[0.95rem] w-auto" />
        {descriptor && <span className="text-center text-[0.5rem] font-medium tracking-[0.34em] text-brand-fg">AGRITURISMO &amp; RESIDENZE</span>}
      </span>
    </span>
  );
}
