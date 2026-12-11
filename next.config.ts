import type { NextConfig } from "next";

/**
 * Header di sicurezza statici, validi per ogni risposta.
 * La Content-Security-Policy (con nonce per-richiesta) è generata in `src/proxy.ts`.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(self), usb=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  // Cache Components resta disattivato di proposito: ogni pagina è renderizzata
  // per-richiesta perché la CSP usa un nonce univoco (vedi src/proxy.ts) e le
  // scene WebGL/GSAP devono smontarsi davvero quando si cambia pagina.
  poweredByHeader: false,
  devIndicators: { position: "bottom-right" },
  reactStrictMode: true,
  // PGlite (Postgres WASM usato in modalità demo) deve restare un pacchetto Node esterno.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/@electric-sql/pglite/dist/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Le API non devono mai finire in cache condivise.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/admin/dashboard", destination: "/admin", permanent: true },
      { source: "/prenota", destination: "/appartamenti", permanent: false },
    ];
  },
};

export default nextConfig;
