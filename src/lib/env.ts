import "server-only";

/**
 * Configurazione centralizzata lato server.
 * Ogni integrazione ha un fallback "demo" così la bozza funziona anche senza
 * servizi reali collegati. In produzione basta valorizzare le variabili.
 */

const str = (v: string | undefined) => (v && v.trim().length > 0 ? v.trim() : undefined);

// Chiavi di test ufficiali Cloudflare Turnstile: passano sempre, valide su qualsiasi dominio.
// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";

// Chiave di firma usata SOLO se APP_SECRET non è configurato (modalità demo).
// In produzione APP_SECRET è obbligatorio: vedi README › Messa in produzione.
const DEMO_APP_SECRET = "cn-demo-secret-do-not-use-in-production-7f3c9a1e5b2d4f60";
const DEMO_STRIPE_WEBHOOK_SECRET = "whsec_demo_costanorama_local_signing_key";
const DEMO_CORE829_SECRET = "c829_demo_bookings_signing_key";

export const env = {
  siteUrl: str(process.env.NEXT_PUBLIC_SITE_URL) ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  isProd: process.env.NODE_ENV === "production",

  databaseUrl: str(process.env.DATABASE_URL),

  appSecret: str(process.env.APP_SECRET) ?? DEMO_APP_SECRET,
  appSecretIsDemo: !str(process.env.APP_SECRET),

  stripe: {
    secretKey: str(process.env.STRIPE_SECRET_KEY),
    webhookSecret: str(process.env.STRIPE_WEBHOOK_SECRET) ?? DEMO_STRIPE_WEBHOOK_SECRET,
    webhookSecretIsDemo: !str(process.env.STRIPE_WEBHOOK_SECRET),
    // "enforce" = solo IP ufficiali Stripe; "off" utile in sviluppo locale con Stripe CLI.
    ipAllowlist: (str(process.env.STRIPE_WEBHOOK_IP_ALLOWLIST) ?? "enforce") as "enforce" | "off",
  },

  turnstile: {
    siteKey: str(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) ?? TURNSTILE_TEST_SITE_KEY,
    secret: str(process.env.TURNSTILE_SECRET_KEY) ?? TURNSTILE_TEST_SECRET,
    isTest: !str(process.env.TURNSTILE_SECRET_KEY),
  },

  email: {
    resendKey: str(process.env.RESEND_API_KEY),
    from: str(process.env.EMAIL_FROM) ?? "Costanorama <prenotazioni@costanorama.it>",
    ownerNotify: str(process.env.OWNER_NOTIFY_EMAIL) ?? "info@costanorama.it",
  },

  admin: {
    email: (str(process.env.ADMIN_EMAIL) ?? "admin@costanorama.it").toLowerCase(),
    password: str(process.env.ADMIN_PASSWORD) ?? "Panorama-Demo-2026",
    isDemo: !str(process.env.ADMIN_PASSWORD),
  },

  core829: {
    url: str(process.env.CORE829_BOOKINGS_URL),
    secret: str(process.env.CORE829_BOOKINGS_WEBHOOK_SECRET) ?? DEMO_CORE829_SECRET,
  },

  gaId: str(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
} as const;

/** Modalità di pagamento: Stripe reale (test o live) oppure simulazione locale. */
export const paymentsMode = env.stripe.secretKey ? "stripe" : "demo";
/** Persistenza: Neon (Postgres serverless) oppure PGlite in memoria. */
export const databaseMode = env.databaseUrl ? "neon" : "pglite";
export const isDemo = paymentsMode === "demo" || databaseMode === "pglite";
