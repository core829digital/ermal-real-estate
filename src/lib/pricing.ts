import { diffDays, eachNight, isHighSeason } from "./dates";
import { TOURIST_TAX_CENTS_PER_NIGHT, TOURIST_TAX_MAX_NIGHTS } from "./site";

/**
 * Tariffa speciale su un periodo (eventi, festività, offerte).
 * `end` è l'ultima notte inclusa. percent: variazione sul prezzo stagionale;
 * fixed: prezzo a notte in centesimi. Le regole arrivano già ordinate per
 * priorità (prima le specifiche della residenza, poi le più recenti).
 */
export interface RateRule {
  id: string;
  name: string;
  start: string;
  end: string;
  kind: "percent" | "fixed";
  value: number;
}

export interface PricedApartment {
  base_price_cents: number;
  high_season_price_cents: number;
  cleaning_fee_cents: number;
  min_nights: number;
  guests: number;
  rules?: RateRule[];
}

export interface Quote {
  nights: number;
  breakdown: { date: string; cents: number; high: boolean; rule?: string }[];
  accommodationCents: number;
  cleaningCents: number;
  totalCents: number; // importo pagato online
  touristTaxCents: number; // saldato in struttura (non incluso nel totale online)
}

/** Prima regola attiva che copre la notte (le regole sono già ordinate per priorità). */
export function ruleFor(a: PricedApartment, date: string): RateRule | undefined {
  return a.rules?.find((r) => date >= r.start && date <= r.end);
}

export function seasonalRate(a: PricedApartment, date: string): number {
  return isHighSeason(date) ? a.high_season_price_cents : a.base_price_cents;
}

export function nightlyRate(a: PricedApartment, date: string): number {
  const base = seasonalRate(a, date);
  const rule = ruleFor(a, date);
  if (!rule) return base;
  if (rule.kind === "fixed") return rule.value;
  // arrotondato all'euro: i prezzi pubblicati restano "puliti"
  return Math.max(100, Math.round((base * (100 + rule.value)) / 100 / 100) * 100);
}

/**
 * Preventivo calcolato SEMPRE lato server a partire dai dati del database:
 * il client non può mai imporre un prezzo.
 */
export function computeQuote(a: PricedApartment, checkIn: string, checkOut: string, guests: number): Quote {
  const nights = diffDays(checkIn, checkOut);
  const breakdown = eachNight(checkIn, checkOut).map((date) => {
    const rule = ruleFor(a, date);
    return { date, cents: nightlyRate(a, date), high: isHighSeason(date), ...(rule ? { rule: rule.name } : {}) };
  });
  const accommodationCents = breakdown.reduce((s, n) => s + n.cents, 0);
  const cleaningCents = a.cleaning_fee_cents;
  const touristTaxCents = TOURIST_TAX_CENTS_PER_NIGHT * Math.min(nights, TOURIST_TAX_MAX_NIGHTS) * guests;
  return {
    nights,
    breakdown,
    accommodationCents,
    cleaningCents,
    totalCents: accommodationCents + cleaningCents,
    touristTaxCents,
  };
}

const eur = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });
export const formatEuro = (cents: number) => (cents % 100 === 0 ? eur.format(cents / 100) : eur2.format(cents / 100));
