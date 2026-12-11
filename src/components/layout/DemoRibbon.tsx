import Link from "next/link";

/** Avviso discreto: la bozza usa pagamenti ed email simulati. */
export function DemoRibbon({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[55] hidden md:block">
      <Link
        href="/admin"
        className="flex items-center gap-2 rounded-full border border-line bg-bg-elev/90 px-3.5 py-2 text-[0.72rem] font-semibold text-fg-muted shadow-soft backdrop-blur transition-colors hover:text-fg"
      >
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-warning opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-warning" />
        </span>
        Bozza demo · pagamenti simulati · Backoffice →
      </Link>
    </div>
  );
}
