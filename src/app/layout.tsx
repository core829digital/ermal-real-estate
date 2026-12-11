import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import { themeInitScript } from "@/components/theme/theme";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

// Font del brand (licenza SIL OFL 1.1) serviti localmente: nessuna richiesta a terzi.
// Fraunces: serif variabile "soft" (pesi 300–600, dimensione ottica automatica).
const fraunces = localFont({
  variable: "--font-fraunces",
  display: "swap",
  src: [
    { path: "./fonts/Fraunces.woff2", weight: "300 600", style: "normal" },
    { path: "./fonts/Fraunces-Italic.woff2", weight: "300 600", style: "italic" },
  ],
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

const manrope = localFont({
  variable: "--font-manrope",
  display: "swap",
  src: [
    { path: "./fonts/Manrope-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Manrope-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Manrope-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Manrope-700.woff2", weight: "700", style: "normal" },
  ],
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: `${site.name} · ${site.descriptor} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: `${site.name} — ${site.tagline}`, description: site.description },
  icons: {
    other: [{ rel: "mask-icon", url: "/safari-pinned-tab.svg", color: "#6093AC" }],
  },
  other: { "msapplication-config": "/browserconfig.xml", "msapplication-TileColor": "#6093AC" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4ECDF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B161B" },
  ],
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Il nonce generato dal proxy autorizza l'unico script inline (tema anti-flash).
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="it" suppressHydrationWarning className={`${fraunces.variable} ${manrope.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg antialiased">{children}</body>
    </html>
  );
}
