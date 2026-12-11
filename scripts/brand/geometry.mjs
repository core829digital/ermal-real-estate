// Costanorama (Costallaia + Panorama) — geometria del marchio.
// Simbolo: monogramma calligrafico C + N, il punto esatto in cui i due nomi
// si fondono (COSTA|NORAMA). La C, ampia, abbraccia come la costa; le aste
// della N tracciano il profilo di due colline e nella loro valle tramonta un
// piccolo sole Miele. Lettere da Fraunces corsivo (taglio "Monogram", SOFT 0,
// WONK 1), convertite in tracciati: i file finali non dipendono dai font.

import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
export const tokens = JSON.parse(fs.readFileSync(path.join(root, "brand/tokens.json"), "utf8"));
const C = Object.fromEntries(Object.entries(tokens.colors).map(([k, v]) => [k, v.hex]));
export { C as COLORS };

// ---------------------------------------------------------------------------
// Tipografia → tracciati vettoriali (niente dipendenza dai font nei file finali)
// ---------------------------------------------------------------------------
const fontCache = new Map();
function font(file) {
  if (!fontCache.has(file)) {
    const buf = fs.readFileSync(path.join(root, "brand/fonts", file));
    fontCache.set(file, opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  }
  return fontCache.get(file);
}

/**
 * Serializza un tracciato opentype.js. Non si usa Path.toPathData(): in alcuni
 * casi concatena due numeri senza separatore ("29.16" + "0" → "29.160").
 */
export const round = (n) => Math.round(n * 100) / 100;
const num = (v) => String(Math.round(v * 1000) / 1000);
function serialize(p) {
  return p.commands
    .map((c) =>
      c.type === "M" || c.type === "L"
        ? `${c.type}${num(c.x)} ${num(c.y)}`
        : c.type === "Q"
          ? `Q${num(c.x1)} ${num(c.y1)} ${num(c.x)} ${num(c.y)}`
          : c.type === "C"
            ? `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`
            : "Z"
    )
    .join("");
}

/** Restituisce { d, width, capHeight } del testo con tracking in em. */
export function textPath(text, { file, size, tracking = 0, x = 0, y = 0 }) {
  const f = font(file);
  const scale = size / f.unitsPerEm;
  const glyphs = Array.from(text).map((ch) => f.charToGlyph(ch));
  let cursor = x;
  const parts = [];
  glyphs.forEach((g, i) => {
    parts.push(serialize(g.getPath(cursor, y, size)));
    cursor += g.advanceWidth * scale;
    if (i < glyphs.length - 1) {
      cursor += (f.getKerningValue(g, glyphs[i + 1]) || 0) * scale;
      cursor += tracking * size;
    }
  });
  return {
    d: parts.join(""),
    width: cursor - x,
    capHeight: (f.tables.os2.sCapHeight || f.unitsPerEm * 0.7) * scale,
  };
}

/** Calcola il tracking necessario perché `text` occupi esattamente `targetWidth`. */
export function trackingFor(text, file, size, targetWidth) {
  const base = textPath(text, { file, size, tracking: 0 }).width;
  return (targetWidth - base) / (size * (text.length - 1));
}

// ---------------------------------------------------------------------------
// Monogramma C + N
// ---------------------------------------------------------------------------
export const FONT_MONOGRAM = "Fraunces-Monogram.ttf"; // corsivo wght 420, opsz 144
export const FONT_MONOGRAM_SMALL = "Fraunces-Monogram-Small.ttf"; // wght 600, opsz 72: ≤ 48 px

/** Lettera con altezza delle maiuscole `cap`; angolo basso-sinistro del box in (x, base). */
function glyphAt(file, ch, cap, x, base) {
  const f = font(file);
  const size = cap / (f.tables.os2.sCapHeight / f.unitsPerEm);
  const g = f.charToGlyph(ch);
  const bb = g.getPath(0, 0, size).getBoundingBox();
  const p = g.getPath(x - bb.x1, base, size);
  return { d: serialize(p), bb: p.getBoundingBox() };
}

/**
 * Costruzione (unità di lavoro): C alta 150 con il box a x 22 e base 178;
 * N alta 104 a x 62 e base 166, così la coda della C raggiunge il piede della
 * N; sole r 6 al 56% della N, 13 sotto la sua sommità: nella valle tra le aste.
 * Il risultato è riportato all'origine con un margine ottico di 2 unità.
 */
function buildMonogram(file) {
  const c = glyphAt(file, "C", 150, 22, 178);
  const n = glyphAt(file, "N", 104, 62, 166);
  const sun = { cx: n.bb.x1 + (n.bb.x2 - n.bb.x1) * 0.56, cy: n.bb.y1 + 13, r: 6 };
  const m = 2;
  const x1 = Math.min(c.bb.x1, n.bb.x1) - m;
  const y1 = Math.min(c.bb.y1, n.bb.y1, sun.cy - sun.r) - m;
  const x2 = Math.max(c.bb.x2, n.bb.x2) + m;
  const y2 = Math.max(c.bb.y2, n.bb.y2) + m;
  return {
    c: shiftPath(c.d, -x1, -y1),
    n: shiftPath(n.d, -x1, -y1),
    sun: { cx: round(sun.cx - x1), cy: round(sun.cy - y1), r: sun.r },
    w: round(x2 - x1),
    h: round(y2 - y1),
  };
}

/** Trasla un tracciato assoluto (solo comandi M L Q C Z, come quelli di serialize). */
function shiftPath(d, dx, dy) {
  return d.replace(/([MLQC])([^MLQCZ]+)/g, (_, cmd, args) => {
    const v = args.trim().split(/[\s,]+/).map(Number);
    return cmd + v.map((n, i) => num(n + (i % 2 ? dy : dx))).join(" ");
  });
}

export const MONOGRAM = buildMonogram(FONT_MONOGRAM);
export const MONOGRAM_SMALL = buildMonogram(FONT_MONOGRAM_SMALL);
export const SYMBOL_W = MONOGRAM.w;
export const SYMBOL_H = MONOGRAM.h;

/** Palette del monogramma per fondo. */
export const MONOGRAM_TONES = {
  light: { c: C.ink, n: C.ral5024Deep, sun: C.miele },
  night: { c: C.calce, n: C.azzurro, sun: C.miele },
};

/**
 * Monogramma a colori. `simple` usa il taglio pesante per le piccole misure
 * (favicon ≤ 48 px), centrato nello stesso riquadro SYMBOL_W × SYMBOL_H.
 */
export function symbolColor({ x = 0, y = 0, scale = 1, simple = false, night = false, tones } = {}) {
  const k = tones ?? MONOGRAM_TONES[night ? "night" : "light"];
  const M = simple ? MONOGRAM_SMALL : MONOGRAM;
  const fit = Math.min(SYMBOL_W / M.w, SYMBOL_H / M.h);
  const ox = (SYMBOL_W - M.w * fit) / 2;
  const oy = (SYMBOL_H - M.h * fit) / 2;
  return `<g transform="translate(${round(x)} ${round(y)}) scale(${scale})"><g transform="translate(${round(ox)} ${round(oy)}) scale(${round(fit * 10000) / 10000})">
  <path d="${M.c}" fill="${k.c}"/>
  <path d="${M.n}" fill="${k.n}"/>
  <circle cx="${M.sun.cx}" cy="${M.sun.cy}" r="${M.sun.r}" fill="${k.sun}"/>
</g></g>`;
}

/** Monogramma monocromatico (stampa, timbri, incisioni, Safari pinned tab). */
export function symbolMono({ x = 0, y = 0, scale = 1, color = C.ink, simple = false } = {}) {
  return symbolColor({ x, y, scale, simple, tones: { c: color, n: color, sun: color } });
}

export const FONT_DISPLAY = "Fraunces-Wordmark.ttf"; // tondo wght 300, opsz 144, SOFT 0
export const FONT_TEXT = "Manrope-500.ttf";
export const WORDMARK_TRACKING = 0.16;

/**
 * Wordmark su due righe: COSTANORAMA (serif, nome unico del brand) +
 * descrittore AGRITURISMO & RESIDENZE (sans spaziato), centrato e affiancato
 * da filetti che completano esattamente la larghezza del nome.
 */
export const BRAND_WORD = "COSTANORAMA";
export const DESCRIPTOR = "AGRITURISMO & RESIDENZE";
export function wordmark({ x = 0, y = 0, capHeight = 40, color = C.ink, accent = C.ral5024, align = "left", descriptor = true } = {}) {
  const fDisp = font(FONT_DISPLAY);
  const dispSize = capHeight / (fDisp.tables.os2.sCapHeight / fDisp.unitsPerEm);
  const probe = textPath(BRAND_WORD, { file: FONT_DISPLAY, size: dispSize, tracking: WORDMARK_TRACKING });
  const width = probe.width;
  const ox = align === "center" ? x - width / 2 : x;
  const baseTop = y + capHeight;
  const topP = textPath(BRAND_WORD, { file: FONT_DISPLAY, size: dispSize, tracking: WORDMARK_TRACKING, x: ox, y: baseTop });
  if (!descriptor) {
    return { svg: `<g><path d="${topP.d}" fill="${color}"/></g>`, width, height: capHeight };
  }
  const subCap = capHeight * 0.24;
  const fText = font(FONT_TEXT);
  const subSize = subCap / (fText.tables.os2.sCapHeight / fText.unitsPerEm);
  const gap = capHeight * 0.46;
  const ruleGap = capHeight * 0.26;
  // tracking ampio di base; se lo spazio non basta, si riduce fino a farlo stare.
  let tr = 0.3;
  let subW = textPath(DESCRIPTOR, { file: FONT_TEXT, size: subSize, tracking: tr }).width;
  const minRule = width * 0.06;
  while (subW + 2 * (minRule + ruleGap) > width && tr > 0.05) {
    tr -= 0.01;
    subW = textPath(DESCRIPTOR, { file: FONT_TEXT, size: subSize, tracking: tr }).width;
  }
  const ruleW = (width - subW - 2 * ruleGap) / 2;
  const baseSub = baseTop + gap + subCap;
  const subP = textPath(DESCRIPTOR, { file: FONT_TEXT, size: subSize, tracking: tr, x: ox + ruleW + ruleGap, y: baseSub });
  const ruleY = baseSub - subCap / 2;
  const sw = Math.max(1, capHeight * 0.03);
  const svg = `<g>
  <path d="${topP.d}" fill="${color}"/>
  <path d="${subP.d}" fill="${accent}"/>
  <path d="M${ox} ${ruleY}H${ox + ruleW}M${ox + width - ruleW} ${ruleY}H${ox + width}" stroke="${accent}" stroke-width="${sw}" stroke-linecap="round"/>
</g>`;
  return { svg, width, height: baseSub - y };
}

export function svgDoc(w, h, body, { bg } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(w)} ${round(h)}" width="${round(w)}" height="${round(h)}">${
    bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ""
  }${body}</svg>\n`;
}


/** Logo orizzontale: monogramma + wordmark (il monogramma è alto 2,9 × le maiuscole). */
export function logoHorizontal({ variant = "color", textColor, accent, pad = 0, night = false } = {}) {
  const capHeight = 30;
  const symH = capHeight * 2.9;
  const k = symH / SYMBOL_H;
  const gap = capHeight * 0.95;
  const probe = wordmark({ capHeight, color: textColor, accent });
  const H = Math.max(symH, probe.height) + pad * 2;
  const sym = variant === "mono" ? symbolMono({ x: pad, y: pad, scale: k, color: textColor }) : symbolColor({ x: pad, y: pad, scale: k, night });
  const tx = pad + SYMBOL_W * k + gap;
  const ty = pad + (symH - probe.height) / 2;
  const wm = wordmark({ x: tx, y: ty, capHeight, color: textColor, accent });
  return { w: tx + wm.width + pad, h: H, body: sym + wm.svg };
}

/** Logo verticale (stacked): monogramma centrato sopra il wordmark. */
export function logoStacked({ variant = "color", textColor, accent, pad = 0, night = false } = {}) {
  const capHeight = 30;
  const symH = capHeight * 4.2;
  const k = symH / SYMBOL_H;
  const probe = wordmark({ capHeight, color: textColor, accent });
  const W = Math.max(probe.width, SYMBOL_W * k) + pad * 2;
  const sym = variant === "mono" ? symbolMono({ x: (W - SYMBOL_W * k) / 2, y: pad, scale: k, color: textColor }) : symbolColor({ x: (W - SYMBOL_W * k) / 2, y: pad, scale: k, night });
  const ty = pad + symH + capHeight * 1.1;
  const wm = wordmark({ x: W / 2, y: ty, capHeight, color: textColor, accent, align: "center" });
  return { w: W, h: ty + wm.height + pad, body: sym + wm.svg };
}

/** Solo wordmark. */
export function logoWordmark({ textColor, accent, pad = 0 } = {}) {
  const wm = wordmark({ x: pad, y: pad, capHeight: 40, color: textColor, accent });
  return { w: wm.width + pad * 2, h: wm.height + pad * 2, body: wm.svg };
}

/** Icona applicazione: fondo Inchiostro con il monogramma in tinte notte, centrato otticamente. */
export function appIcon({ size = 1024, radius = 0, maskable = false, simple = false, bg = C.ink } = {}) {
  // safe-zone maskable: il contenuto deve stare in un cerchio di raggio 40%
  const fill = maskable ? 0.56 : simple ? 0.9 : 0.68;
  const scale = (size * fill) / Math.max(SYMBOL_W, SYMBOL_H);
  const x = (size - SYMBOL_W * scale) / 2;
  const y = (size - SYMBOL_H * scale) / 2;
  const rect = `<rect width="${size}" height="${size}"${radius ? ` rx="${radius}"` : ""} fill="${bg}"/>`;
  return svgDoc(size, size, rect + symbolColor({ x: round(x), y: round(y), scale, simple, night: bg === C.ink || bg === C.notte }));
}
