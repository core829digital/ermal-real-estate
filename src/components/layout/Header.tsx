"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useLenis } from "@/components/motion/SmoothScroll";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ButtonLink } from "@/components/ui/Button";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { MobileMenu } from "./MobileMenu";

export function Header() {
  const pathname = usePathname();
  const lenis = useLenis();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 320 && y > prev + 2 && !menu);
    if (y < prev - 2) setHidden(false);
  });

  // eslint-disable-next-line react-hooks/set-state-in-effect -- chiude il menu al cambio pagina
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (menu) lenis?.stop();
    else lenis?.start();
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu, lenis]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: hidden ? "-110%" : 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4"
      >
        <div
          className={cn(
            "mx-auto flex h-16 max-w-[1440px] items-center justify-between rounded-full pr-2 pl-5 transition-[background-color,box-shadow,border-color] duration-500",
            scrolled || menu ? "border border-line/80 bg-bg/80 shadow-soft backdrop-blur-xl" : "border border-transparent"
          )}
        >
          <Link href="/" aria-label={`${site.name} — home`} className="relative z-10 transition-opacity hover:opacity-80">
            <Logo symbolClassName="h-8" />
          </Link>

          <nav aria-label="Principale" className="hidden items-center gap-1 lg:flex">
            {site.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-full px-4 py-2 text-[0.84rem] font-medium transition-colors",
                  isActive(item.href) ? "text-fg" : "text-fg-muted hover:text-fg"
                )}
              >
                {isActive(item.href) && (
                  <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-fg/[0.06]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                )}
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle className="hidden sm:grid" />
            <ButtonLink href="/appartamenti" variant="primary" size="sm" className="hidden h-11 px-5 sm:inline-flex">
              Prenota ora
            </ButtonLink>
            <button
              type="button"
              aria-label={menu ? "Chiudi il menu" : "Apri il menu"}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              onClick={() => setMenu((m) => !m)}
              className="relative z-10 grid size-11 place-items-center rounded-full bg-fg text-bg lg:hidden"
            >
              <span className="relative block h-3 w-5">
                <span className={cn("absolute left-0 block h-[1.5px] w-5 bg-current transition-all duration-500", menu ? "top-1.5 rotate-45" : "top-0")} />
                <span className={cn("absolute left-0 block h-[1.5px] w-5 bg-current transition-all duration-500", menu ? "top-1.5 -rotate-45" : "top-3")} />
              </span>
            </button>
          </div>
        </div>
      </motion.header>
      <AnimatePresence>{menu && <MobileMenu onClose={() => setMenu(false)} />}</AnimatePresence>
    </>
  );
}
