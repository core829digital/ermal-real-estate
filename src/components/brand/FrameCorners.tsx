import { cn } from "@/lib/utils";

/**
 * Segni d'angolo da mirino, gli stessi della fascia panoramica dell'hero:
 * inquadrano una foto senza chiuderla. Il contenitore deve essere `relative`
 * e non tagliare il contenuto (i segni stanno appena fuori dal bordo).
 */
export function FrameCorners({ className, tone = "line" }: { className?: string; /** "current": segue il colore del testo (scene con fondo che cambia). */ tone?: "line" | "current" }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0 z-10", className)}>
      {(["tl", "tr", "bl", "br"] as const).map((c) => (
        <span key={c} data-c={c} className="hero-corner" style={tone === "current" ? { borderColor: "color-mix(in oklab, currentColor 35%, transparent)" } : undefined} />
      ))}
    </span>
  );
}
