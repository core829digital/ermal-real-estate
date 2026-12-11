import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Marchio Costanorama.
 * Simbolo: l'arco del casale che incornicia il panorama delle colline
 * (geometria identica a brand/kit, riquadro nativo 76×96).
 */
const ARCH = "M0 96V38A38 38 0 0 1 76 38V96Z";

export function BrandSymbol({ className, variant = "color", title }: { className?: string; variant?: "color" | "mono" | "night"; title?: string }) {
  const id = useId().replace(/[:«»]/g, "");
  const clip = `arch-${id}`;
  if (variant === "mono") {
    return (
      <svg viewBox="0 0 76 96" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
        <defs>
          <clipPath id={clip}>
            <path d={ARCH} />
          </clipPath>
        </defs>
        <path d="M2.5 96V38A35.5 35.5 0 0 1 73.5 38V96" fill="none" stroke="currentColor" strokeWidth="5" />
        <g clipPath={`url(#${clip})`}>
          <path d="M0 63C18 50 38 48 76 57" fill="none" stroke="currentColor" strokeWidth="4" />
          <g fill="currentColor">
            <circle cx="52" cy="30" r="7" />
            <path d="M22 42C24.7 50 25.8 62 24.6 78H19.4C18.2 62 19.3 50 22 42Z" />
            <path d="M31 53C32.9 59 33.6 66 32.8 76H29.2C28.4 66 29.1 59 31 53Z" />
            <path d="M0 80C26 68 52 76 76 72V96H0Z" />
          </g>
        </g>
      </svg>
    );
  }
  const night = variant === "night";
  return (
    <svg viewBox="0 0 76 96" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <clipPath id={clip}>
          <path d={ARCH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="76" height="96" fill={night ? "#19373E" : "#BBE8ED"} />
        <circle cx="52" cy="32" r="8" fill={night ? "#E6F7F9" : "#FFFFFF"} />
        <path d="M0 66C18 52 38 50 76 60V96H0Z" fill={night ? "#3B6A82" : "#89BBC8"} />
        <path d="M22 42C24.7 50 25.8 62 24.3 74H19.7C18.2 62 19.3 50 22 42Z" fill={night ? "#0A161D" : "#1E3E4F"} />
        <path d="M31 53C32.9 59 33.6 66 32.6 74H29.4C28.4 66 29.1 59 31 53Z" fill={night ? "#0A161D" : "#1E3E4F"} />
        <path d="M0 76C22 62 48 68 76 72V96H0Z" fill={night ? "#2F5A70" : "#6093AC"} />
        <path d="M0 88C28 76 54 84 76 80V96H0Z" fill={night ? "#1E3E4F" : "#2F5A70"} />
      </g>
    </svg>
  );
}

/** Logo orizzontale: simbolo + COSTANORAMA (Instrument Serif, tracking 0.05em). */
export function Logo({ className, descriptor = false, symbolClassName }: { className?: string; descriptor?: boolean; symbolClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandSymbol className={cn("h-8 w-auto shrink-0", symbolClassName)} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.45rem] tracking-[0.05em] leading-none">COSTANORAMA</span>
        {descriptor && <span className="mt-1 text-[0.5rem] font-semibold tracking-[0.3em] text-fg-muted">AGRITURISMO &amp; RESIDENZE</span>}
      </span>
    </span>
  );
}
