import Link from "next/link";
import { BrandSymbol } from "@/components/brand/Logo";
import { CookiePrefsLink } from "@/components/layout/CookiePrefsLink";
import { FacebookIcon, InstagramIcon } from "@/components/ui/SocialIcons";
import { site } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-inchiostro text-[#f1e9dc] dark:bg-[#071016]">
      <div className="container-x pt-24 pb-10">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow !text-miele">Restiamo in contatto</p>
            <p className="display mt-5 max-w-md text-[2.6rem] leading-[1.02] sm:text-5xl">
              Le colline cambiano colore ogni stagione. <em className="text-miele">Venite a vederlo.</em>
            </p>
            <div className="mt-8 flex gap-3">
              <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid size-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-miele hover:text-miele">
                <InstagramIcon className="size-[1.1rem]" />
              </a>
              <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-miele hover:text-miele">
                <FacebookIcon className="size-[1.1rem]" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#b3aa9c] uppercase">Esplora</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                {site.nav.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="link-underline">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#b3aa9c] uppercase">Contatti</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                <li>
                  <a className="link-underline" href={`mailto:${site.contacts.email}`}>
                    {site.contacts.email}
                  </a>
                </li>
                <li>
                  <a className="link-underline" href={`tel:${site.contacts.phone.replace(/\s/g, "")}`}>
                    {site.contacts.phone}
                  </a>
                </li>
                <li className="text-[#b3aa9c]">{site.contacts.address}</li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#b3aa9c] uppercase">Soggiorno</p>
              <ul className="mt-5 space-y-3 text-[0.95rem] text-[#b3aa9c]">
                <li>Check-in {site.contacts.checkIn}</li>
                <li>Check-out {site.contacts.checkOut}</li>
                <li>Cancellazione gratuita fino a 14 giorni</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Wordmark monumentale */}
        <div className="@container mt-24 border-t border-white/10 pt-10" aria-hidden>
          <div className="flex items-end gap-[2.2cqw]">
            <BrandSymbol variant="night" className="h-[12cqw] w-auto shrink-0" />
            <span data-footer-wordmark className="font-display text-[11.4cqw] leading-[0.74] tracking-[0.04em] whitespace-nowrap text-[#f1e9dc]/95">
              COSTANORAMA
            </span>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 text-[0.8rem] text-[#b3aa9c] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.name} · {site.descriptor}. Tutti i diritti riservati.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/privacy" className="link-underline">
              Privacy
            </Link>
            <CookiePrefsLink />
            <a href="https://core829.net" target="_blank" rel="noopener noreferrer" className="link-underline">
              Design &amp; sviluppo CORE829
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
