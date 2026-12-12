"use client";

import { useEffect, useState } from "react";
import { BrandSymbol } from "@/components/brand/Logo";
import { visit } from "@/lib/first-visit";

/**
 * Ingresso di ogni pagina: il velo di calce si apre dalla linea dell'orizzonte,
 * verso l'alto e verso il basso, e rivela il contenuto. Al primo ingresso compare il simbolo del marchio;
 * nelle navigazioni successive l'apertura è più breve e silenziosa.
 * Solo CSS (vedi `.threshold` in globals.css): parte anche prima del JS,
 * non intercetta click, scompare con "riduci animazioni".
 * Niente transform sul contenitore: romperebbe gli elementi "pinned" di GSAP.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [first] = useState(() => visit.first);
  const [done, setDone] = useState(false);

  useEffect(() => {
    visit.first = false;
  }, []);

  return (
    <>
      {!done && (
        <div
          aria-hidden
          className="threshold"
          data-quick={first ? undefined : ""}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setDone(true);
          }}
        >
          {first && (
            <div className="threshold-mark flex flex-col items-center gap-5">
              <BrandSymbol className="h-16 w-auto" />
              <span className="eyebrow">Costallaia · Toscana</span>
            </div>
          )}
        </div>
      )}
      {/* Contenitore neutro (senza transform): React smonta lui e non le sezioni
          "pinned", che GSAP sposta dentro un proprio pin-spacer. */}
      <div>{children}</div>
    </>
  );
}
