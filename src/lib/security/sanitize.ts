/**
 * Sanitizzazione dell'input testuale (difesa in profondità contro XSS e
 * injection). Il sito non renderizza MAI HTML fornito dagli utenti: React
 * esegue l'escaping in output e qui normalizziamo comunque l'input in testo
 * puro prima di salvarlo.
 */

// Caratteri di controllo C0/C1 (eccetto \t \n), zero-width, bidi-override (trojan source).
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const TAGS = /<\/?[a-z!?][^>]*>/gi;
const DANGEROUS_SCHEMES = /\b(?:javascript|vbscript|data)\s*:/gi;

export interface SanitizeOptions {
  maxLength?: number;
  multiline?: boolean;
}

export function sanitizeText(input: unknown, { maxLength = 500, multiline = false }: SanitizeOptions = {}): string {
  if (typeof input !== "string") return "";
  let s = input.normalize("NFKC").replace(CONTROL, "");
  s = s.replace(TAGS, "").replace(DANGEROUS_SCHEMES, "");
  s = s.replace(/[<>]/g, ""); // nessuna parentesi angolare residua
  if (multiline) {
    s = s.replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
    s = s
      .split("\n")
      .map((l) => l.trim())
      .join("\n");
  } else {
    s = s.replace(/\s+/g, " ");
  }
  return s.trim().slice(0, maxLength);
}

export function sanitizeEmail(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.normalize("NFKC").replace(CONTROL, "").replace(/\s/g, "").toLowerCase().slice(0, 254);
}

export function sanitizePhone(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.replace(/[^\d+()\-\s]/g, "").replace(/\s+/g, " ").trim().slice(0, 32);
}

/** Escaping per contesti HTML costruiti a mano (template email). */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Serializzazione sicura per <script type="application/ld+json">. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
