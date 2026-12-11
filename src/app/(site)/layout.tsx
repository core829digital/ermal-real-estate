import { headers } from "next/headers";
import { Analytics } from "@/components/analytics/Analytics";
import { CookieBanner } from "@/components/analytics/CookieBanner";
import { DemoRibbon } from "@/components/layout/DemoRibbon";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { env, isDemo } from "@/lib/env";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <SmoothScroll>
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg">
        Vai al contenuto
      </a>
      <Header />
      <main id="contenuto">{children}</main>
      <Footer />
      <CookieBanner analyticsEnabled={Boolean(env.gaId)} />
      <Analytics gaId={env.gaId} nonce={nonce} />
      <DemoRibbon show={isDemo} />
    </SmoothScroll>
  );
}
