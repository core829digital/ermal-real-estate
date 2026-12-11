import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "brand" | "outline" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-semibold tracking-[0.01em] transition-[background-color,color,border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap";
const variants: Record<Variant, string> = {
  // Inchiostro su calce / azzurro su notte: massima leggibilità.
  primary: "bg-fg text-bg hover:shadow-lift",
  // Azzurro RAL 5024 con testo inchiostro (contrasto 4.87:1, AA).
  brand: "bg-brand text-on-brand hover:bg-azzurro hover:shadow-lift",
  outline: "border border-current/25 hover:border-current/60 hover:bg-current/5",
  ghost: "hover:bg-current/8",
  light: "bg-white/90 text-inchiostro backdrop-blur hover:bg-white",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.8rem]",
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-[0.95rem]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

/** Etichetta con scorrimento verticale al passaggio del mouse. */
function Label({ children, arrow }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      <span className="relative block overflow-hidden">
        <span className="block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:-translate-y-full">{children}</span>
        <span aria-hidden className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:translate-y-0">
          {children}
        </span>
      </span>
      {arrow && <ArrowUpRight className="size-4 transition-transform duration-500 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" strokeWidth={2} />}
    </>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
  arrow,
  ...rest
}: { href: string; variant?: Variant; size?: Size; arrow?: boolean } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      <Label arrow={arrow}>{children}</Label>
    </Link>
  );
}

export function Button({
  variant,
  size,
  className,
  children,
  arrow,
  loading,
  ...rest
}: { variant?: Variant; size?: Size; arrow?: boolean; loading?: boolean } & ComponentProps<"button">) {
  return (
    <button className={buttonClass(variant, size, className)} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <span className="flex items-center gap-2">
          <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
          <span>{children}</span>
        </span>
      ) : (
        <Label arrow={arrow}>{children}</Label>
      )}
    </button>
  );
}
