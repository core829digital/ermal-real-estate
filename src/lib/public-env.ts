/** Variabili pubbliche (inlined in fase di build: nessun segreto qui). */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";
export const TURNSTILE_IS_TEST = !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
