// Costanorama (Costallaia + Panorama) — geometria del marchio.
// Il simbolo è disegnato in un riquadro nativo 76 × 96 (unità SVG):
// l'arco del casale (agriturismo) che incornicia il panorama delle colline.
// Tutte le coordinate sono intenzionali e documentate nel brand book.

import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
export const tokens = JSON.parse(fs.readFileSync(path.join(root, "brand/tokens.json"), "utf8"));
const C = Object.fromEntries(Object.entries(tokens.colors).map(([k, v]) => [k, v.hex]));
export { C as COLORS };

export const SYMBOL_W = 76;
export const SYMBOL_H = 96;

const ARCH = "M0 96V38A38 38 0 0 1 76 38V96Z";
const HILL_BACK = "M0 66C18 52 38 50 76 60V96H0Z";
const HILL_MID = "M0 76C22 62 48 68 76 72V96H0Z";
const HILL_FRONT = "M0 88C28 76 54 84 76 80V96H0Z";
const CYPRESS_A = "M22 42C24.7 50 25.8 62 24.3 74H19.7C18.2 62 19.3 50 22 42Z";
const CYPRESS_B = "M31 53C32.9 59 33.6 66 32.6 74H29.4C28.4 66 29.1 59 31 53Z";

let uid = 0;
const nextId = (p) => `${p}${++uid}`;

/** Simbolo a colori (cielo azzurro, colline in gradazione RAL 5024). */
export function symbolColor({ x = 0, y = 0, scale = 1, simple = false } = {}) {
  const clip = nextId("cp-arch-");
  return `<g transform="translate(${x} ${y}) scale(${scale})">
  <defs><clipPath id="${clip}"><path d="${ARCH}"/></clipPath></defs>
  <g clip-path="url(#${clip})">
    <rect width="76" height="96" fill="${C.azzurro}"/>
    <circle cx="52" cy="32" r="${simple ? 9 : 8}" fill="#FFFFFF"/>
    <path d="${HILL_BACK}" fill="${C.hillMid}"/>
    ${simple ? "" : `<path d="${CYPRESS_A}" fill="${C.cypress}"/><path d="${CYPRESS_B}" fill="${C.cypress}"/>`}
    <path d="${HILL_MID}" fill="${C.ral5024}"/>
    <path d="${HILL_FRONT}" fill="${C.hillDeep}"/>
  </g>
</g>`;
}

/** Simbolo monocromatico (una sola tinta, per stampa, timbri, incisioni). */
const MONO_FRONT = "M0 80C26 68 52 76 76 72V96H0Z";
const MONO_CYPRESS_A = "M22 42C24.7 50 25.8 62 24.6 78H19.4C18.2 62 19.3 50 22 42Z";
const MONO_CYPRESS_B = "M31 53C32.9 59 33.6 66 32.8 76H29.2C28.4 66 29.1 59 31 53Z";
export function symbolMono({ x = 0, y = 0, scale = 1, color = C.ink } = {}) {
  const clip = nextId("cp-mono-");
  const sw = 5;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
  <defs><clipPath id="${clip}"><path d="${ARCH}"/></clipPath></defs>
  <path d="M${sw / 2} 96V38A${38 - sw / 2} ${38 - sw / 2} 0 0 1 ${76 - sw / 2} 38V96" fill="none" stroke="${color}" stroke-width="${sw}"/>
  <g clip-path="url(#${clip})">
    <path d="M0 63C18 50 38 48 76 57" fill="none" stroke="${color}" stroke-width="4"/>
    <g fill="${color}">
      <circle cx="52" cy="30" r="7"/>
      <path d="${MONO_CYPRESS_A}"/>
      <path d="${MONO_CYPRESS_B}"/>
      <path d="${MONO_FRONT}"/>
    </g>
  </g>
</g>`;
}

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

/** Restituisce { d, width, capHeight } del testo con tracking in em. */
export function textPath(text, { file, size, tracking = 0, x = 0, y = 0 }) {
  const f = font(file);
  const scale = size / f.unitsPerEm;
  const glyphs = Array.from(text).map((ch) => f.charToGlyph(ch));
  let cursor = x;
  const parts = [];
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(cursor, y, size).toPathData(3));
    cursor += g.advanceWidth * scale;
    if (i < glyphs.length - 1) {
      cursor += f.getKerningValue(g, glyphs[i + 1]) * scale;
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

export const FONT_DISPLAY = "InstrumentSerif-Regular.ttf";
export const FONT_TEXT = "Manrope-600.ttf";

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
  const probe = textPath(BRAND_WORD, { file: FONT_DISPLAY, size: dispSize, tracking: 0.05 });
  const width = probe.width;
  const ox = align === "center" ? x - width / 2 : x;
  const baseTop = y + capHeight;
  const topP = textPath(BRAND_WORD, { file: FONT_DISPLAY, size: dispSize, tracking: 0.05, x: ox, y: baseTop });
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

export const round = (n) => Math.round(n * 100) / 100;

/** Logo orizzontale: simbolo + wordmark. */
export function logoHorizontal({ variant = "color", textColor, accent, pad = 0 } = {}) {
  const h = 96;
  const capHeight = 34;
  const gap = 26;
  const wm = wordmark({ x: 0, y: 0, capHeight, color: textColor, accent });
  const textBlockH = wm.height;
  const sym =
    variant === "mono"
      ? symbolMono({ x: pad, y: pad, color: textColor })
      : symbolColor({ x: pad, y: pad });
  const tx = pad + SYMBOL_W + gap;
  const ty = pad + (h - textBlockH) / 2 + 6; // compensazione ottica: l'arco pesa in alto
  const wm2 = wordmark({ x: tx, y: ty, capHeight, color: textColor, accent });
  const W = tx + wm2.width + pad;
  const H = h + pad * 2;
  return { w: W, h: H, body: sym + wm2.svg };
}

/** Logo verticale (stacked): simbolo centrato sopra il wordmark. */
export function logoStacked({ variant = "color", textColor, accent, pad = 0 } = {}) {
  const capHeight = 30;
  const probe = wordmark({ capHeight, color: textColor, accent });
  const W = Math.max(probe.width, SYMBOL_W) + pad * 2;
  const symX = (W - SYMBOL_W) / 2;
  const sym =
    variant === "mono"
      ? symbolMono({ x: symX, y: pad, color: textColor })
      : symbolColor({ x: symX, y: pad });
  const ty = pad + SYMBOL_H + 22;
  const wm = wordmark({ x: W / 2, y: ty, capHeight, color: textColor, accent, align: "center" });
  return { w: W, h: ty + wm.height + pad, body: sym + wm.svg };
}

/** Solo wordmark. */
export function logoWordmark({ textColor, accent, pad = 0 } = {}) {
  const wm = wordmark({ x: pad, y: pad, capHeight: 40, color: textColor, accent });
  return { w: wm.width + pad * 2, h: wm.height + pad * 2, body: wm.svg };
}

/** Icona applicazione: quadrato Inchiostro con simbolo a colori centrato. */
export function appIcon({ size = 1024, radius = 0, maskable = false, simple = false, bg = C.ink } = {}) {
  // safe-zone maskable: il contenuto deve stare in un cerchio di raggio 40%
  const fill = maskable ? 0.5 : simple ? 0.8 : 0.66;
  const scale = (size * fill) / SYMBOL_H;
  const w = SYMBOL_W * scale;
  const h = SYMBOL_H * scale;
  const x = (size - w) / 2;
  const y = (size - h) / 2 + (simple ? size * 0.01 : 0);
  const rect = radius ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>` : `<rect width="${size}" height="${size}" fill="${bg}"/>`;
  return svgDoc(size, size, rect + symbolColor({ x: round(x), y: round(y), scale, simple }));
}
