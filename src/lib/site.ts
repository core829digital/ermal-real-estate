/** Costanti del brand e del sito (condivise client/server, nessun segreto). */
export const site = {
  name: "Costanorama",
  etymology: "Costallaia + Panorama",
  descriptor: "Agriturismo & Residenze",
  tagline: "A perdita d’occhio.",
  description:
    "Costanorama è l’agriturismo sulle colline di Costallaia: residenze di campagna, suite e un casale con piscina affacciati su un panorama che non finisce. Prenota online in pochi secondi.",
  locale: "it_IT",
  // Recapiti segnaposto: da sostituire con quelli reali della struttura.
  contacts: {
    email: "info@costanorama.it",
    phone: "+39 000 000 0000",
    whatsapp: "+39 000 000 0000",
    address: "Località Costallaia · Toscana, Italia",
    checkIn: "dalle 16:00 alle 20:00",
    checkOut: "entro le 10:30",
  },
  social: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
  },
  nav: [
    { href: "/appartamenti", label: "Residenze" },
    { href: "/#esperienze", label: "Esperienze" },
    { href: "/#territorio", label: "Territorio" },
    { href: "/blog", label: "Journal" },
    { href: "/contatti", label: "Contatti" },
  ],
} as const;

export const TOURIST_TAX_CENTS_PER_NIGHT = 200; // tassa di soggiorno, per ospite adulto
export const TOURIST_TAX_MAX_NIGHTS = 7;
export const PENDING_HOLD_MINUTES = 35; // blocco date durante il pagamento (≥ durata sessione Stripe, min 30 min)
export const MAX_ADVANCE_DAYS = 540;
