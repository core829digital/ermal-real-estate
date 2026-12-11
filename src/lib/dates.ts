/**
 * Date "di calendario" come stringhe YYYY-MM-DD, sempre in UTC per i calcoli:
 * niente fusi orari o ora legale che spostano i giorni delle prenotazioni.
 */
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function isIsoDate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function toUtc(s: string): number {
  return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
}

export function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(s: string, n: number): string {
  return fromUtc(toUtc(s) + n * DAY);
}

export function diffDays(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY);
}

/** Le notti di un soggiorno: da check-in incluso a check-out escluso. */
export function eachNight(checkIn: string, checkOut: string): string[] {
  const n = diffDays(checkIn, checkOut);
  return Array.from({ length: Math.max(0, n) }, (_, i) => addDays(checkIn, i));
}

/** "Oggi" secondo il fuso della struttura (Europe/Rome). */
export function todayInRome(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts; // en-CA → YYYY-MM-DD
}

export function monthStart(s: string): string {
  return `${s.slice(0, 7)}-01`;
}

export function addMonths(s: string, n: number): string {
  const y = +s.slice(0, 4);
  const m = +s.slice(5, 7) - 1 + n;
  const d = new Date(Date.UTC(y, m, 1));
  return d.toISOString().slice(0, 10);
}

export function daysInMonth(s: string): number {
  const y = +s.slice(0, 4);
  const m = +s.slice(5, 7);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 0 = lunedì … 6 = domenica (calendario europeo). */
export function weekdayMon0(s: string): number {
  return (new Date(toUtc(s)).getUTCDay() + 6) % 7;
}

/** Alta stagione: 1 giugno – 30 settembre e festività 20 dicembre – 6 gennaio. */
export function isHighSeason(s: string): boolean {
  const m = +s.slice(5, 7);
  const d = +s.slice(8, 10);
  if (m >= 6 && m <= 9) return true;
  if ((m === 12 && d >= 20) || (m === 1 && d <= 6)) return true;
  return false;
}

const fmtLong = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fmtShort = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtWeekday = new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const fmtMonth = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatDateLong = (s: string) => fmtLong.format(toUtc(s));
export const formatDateShort = (s: string) => fmtShort.format(toUtc(s));
export const formatDateWeekday = (s: string) => fmtWeekday.format(toUtc(s));
export const formatMonth = (s: string) => {
  const t = fmtMonth.format(toUtc(s));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const fmtDateTime = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Rome",
});
export const formatDateTime = (isoTs: string) => fmtDateTime.format(new Date(isoTs));

export function relativeTime(isoTs: string, now = Date.now()): string {
  const diff = Math.round((new Date(isoTs).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat("it", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}
