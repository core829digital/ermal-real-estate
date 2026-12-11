import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { BookingStatus, PaymentStatus } from "@/lib/data/types";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={cn("rounded-3xl border border-line bg-bg p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const STATUS: Record<BookingStatus, { l: string; c: string }> = {
  confirmed: { l: "Confermata", c: "bg-success/12 text-success" },
  pending: { l: "In attesa", c: "bg-warning/15 text-warning" },
  cancelled: { l: "Annullata", c: "bg-danger/12 text-danger" },
  expired: { l: "Scaduta", c: "bg-fg/8 text-fg-muted" },
  blocked: { l: "Blocco", c: "bg-brand/15 text-brand-fg" },
};
export function StatusBadge({ status }: { status: BookingStatus }) {
  const s = STATUS[status];
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[0.7rem] font-semibold whitespace-nowrap", s.c)}>{s.l}</span>;
}

const PAY: Record<PaymentStatus, string> = { paid: "Pagato", unpaid: "Da pagare", refunded: "Rimborsato", failed: "Fallito", offline: "Offline" };
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold whitespace-nowrap", status === "paid" ? "border-success/30 text-success" : status === "failed" ? "border-danger/30 text-danger" : "border-line text-fg-muted")}>
      {PAY[status]}
    </span>
  );
}

export const SOURCE_LABEL = { website: "Sito", manual: "Manuale", core829: "CORE829", block: "Blocco" } as const;

/** Pulsante per scaricare un'esportazione (route handler, non una pagina: niente <Link>). */
export function DownloadLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a download href={href} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:bg-fg/5">
      {children}
    </a>
  );
}
