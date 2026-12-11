"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      <p className="eyebrow">Qualcosa non ha funzionato</p>
      <h1 className="display mt-4 text-6xl">Un temporale passeggero.</h1>
      <p className="mt-4 max-w-md text-fg-muted">Si è verificato un errore imprevisto. Riprova tra un istante.</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-fg-subtle">Codice: {error.digest}</p>}
      <button type="button" onClick={reset} className="mt-10 inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-semibold text-bg">
        Riprova
      </button>
    </main>
  );
}
