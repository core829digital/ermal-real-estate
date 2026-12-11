import Link from "next/link";
import { BrandSymbol } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      <BrandSymbol className="h-24 w-auto" />
      <p className="eyebrow mt-10">Errore 404</p>
      <h1 className="display mt-4 text-6xl sm:text-8xl">Fuori dal panorama.</h1>
      <p className="mt-4 max-w-md text-fg-muted">La pagina che cerchi non esiste o è stata spostata.</p>
      <Link href="/" className="mt-10 inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-semibold text-bg">
        Torna alla home
      </Link>
    </main>
  );
}
