// Genera il brand kit completo di Costanorama (Costallaia + Panorama).
// Uso: node scripts/brand/build.mjs
// Output: brand/kit/** (consegna al cliente) + asset del sito in public/ e src/app/.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import * as G from "./geometry.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const KIT = path.join(root, "brand/kit");
const C = G.COLORS;

const mk = (p) => fs.mkdirSync(p, { recursive: true });
const write = (p, s) => {
  mk(path.dirname(p));
  fs.writeFileSync(p, s);
};

fs.rmSync(KIT, { recursive: true, force: true });

// ---------------------------------------------------------------------------
// 1. Master vettoriali
// ---------------------------------------------------------------------------
const PAD = 0;
const logos = {
  // nome file: [generatore, opzioni, sfondo di anteprima]
  "logo-orizzontale-colori": [G.logoHorizontal, { textColor: C.ink, accent: C.ral5024Deep }],
  "logo-orizzontale-colori-negativo": [G.logoHorizontal, { textColor: C.calce, accent: C.azzurro, night: true }],
  "logo-orizzontale-mono-inchiostro": [G.logoHorizontal, { variant: "mono", textColor: C.ink, accent: C.ink }],
  "logo-orizzontale-mono-bianco": [G.logoHorizontal, { variant: "mono", textColor: "#FFFFFF", accent: "#FFFFFF" }],
  "logo-orizzontale-mono-ral5024": [G.logoHorizontal, { variant: "mono", textColor: C.ral5024, accent: C.ral5024 }],
  "logo-verticale-colori": [G.logoStacked, { textColor: C.ink, accent: C.ral5024Deep }],
  "logo-verticale-colori-negativo": [G.logoStacked, { textColor: C.calce, accent: C.azzurro, night: true }],
  "logo-verticale-mono-inchiostro": [G.logoStacked, { variant: "mono", textColor: C.ink, accent: C.ink }],
  "logo-verticale-mono-bianco": [G.logoStacked, { variant: "mono", textColor: "#FFFFFF", accent: "#FFFFFF" }],
  "wordmark-inchiostro": [G.logoWordmark, { textColor: C.ink, accent: C.ral5024Deep }],
  "wordmark-bianco": [G.logoWordmark, { textColor: "#FFFFFF", accent: C.azzurro }],
  "wordmark-travertino": [G.logoWordmark, { textColor: C.calce, accent: C.azzurro }],
};

const svgFiles = {};
for (const [name, [fn, opts]] of Object.entries(logos)) {
  const { w, h, body } = fn({ ...opts, pad: PAD });
  const svg = G.svgDoc(w, h, body);
  svgFiles[name] = { svg, w, h, dir: "01-logo" };
}
const symbols = {
  "simbolo-colori": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolColor()),
  "simbolo-colori-negativo": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolColor({ night: true })),
  "simbolo-colori-piccole-misure": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolColor({ simple: true })),
  "simbolo-mono-inchiostro": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolMono({ color: C.ink })),
  "simbolo-mono-bianco": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolMono({ color: "#FFFFFF" })),
  "simbolo-mono-ral5024": G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolMono({ color: C.ral5024 })),
};
for (const [name, svg] of Object.entries(symbols)) {
  svgFiles[name] = { svg, w: G.SYMBOL_W, h: G.SYMBOL_H, dir: "02-simbolo" };
}

for (const [name, f] of Object.entries(svgFiles)) {
  write(path.join(KIT, f.dir, "svg", `${name}.svg`), f.svg);
}

// ---------------------------------------------------------------------------
// 2. Rendering raster con Chromium (anti-aliasing di qualità, trasparenza)
// ---------------------------------------------------------------------------
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function renderSvg(svg, width, height, out, { background } = {}) {
  await page.setViewportSize({ width, height });
  const html = `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:${
    background ?? "transparent"
  }}svg{display:block;width:${width}px;height:${height}px}</style></head><body>${svg.replace(
    /width="[\d.]+" height="[\d.]+"/,
    `width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"`
  )}</body></html>`;
  await page.setContent(html);
  mk(path.dirname(out));
  await page.screenshot({ path: out, omitBackground: !background, clip: { x: 0, y: 0, width, height } });
}

async function renderHtml(html, width, height, out) {
  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  mk(path.dirname(out));
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width, height } });
}

for (const [name, f] of Object.entries(svgFiles)) {
  for (const W of [512, 1024, 2048]) {
    const H = Math.round((W * f.h) / f.w);
    await renderSvg(f.svg, W, H, path.join(KIT, f.dir, "png", `${name}-${W}px.png`));
  }
}

// ---------------------------------------------------------------------------
// 3. Icone per tutti i dispositivi
// ---------------------------------------------------------------------------
const ICONS = path.join(KIT, "03-icone-dispositivi");
const iconSvg = (size, o = {}) => G.appIcon({ size, ...o });
const iconJobs = [
  ["favicon-16x16.png", 16, { simple: true }],
  ["favicon-32x32.png", 32, { simple: true }],
  ["favicon-48x48.png", 48, { simple: true }],
  ["favicon-96x96.png", 96, {}],
  ["apple-touch-icon.png", 180, {}], // iOS / iPadOS (iOS applica gli angoli)
  ["apple-touch-icon-152x152.png", 152, {}],
  ["apple-touch-icon-167x167.png", 167, {}],
  ["ios-app-store-1024.png", 1024, {}],
  ["android-chrome-192x192.png", 192, {}],
  ["android-chrome-512x512.png", 512, {}],
  ["maskable-icon-192x192.png", 192, { maskable: true }],
  ["maskable-icon-512x512.png", 512, { maskable: true }],
  ["mstile-70x70.png", 70, { simple: true }],
  ["mstile-150x150.png", 150, {}],
  ["mstile-310x310.png", 310, {}],
  ["macos-dock-1024.png", 1024, { radius: 228 }],
];
for (const [file, size, o] of iconJobs) {
  await renderSvg(iconSvg(size, o), size, size, path.join(ICONS, file));
}
// Tile Windows larga 310×150
{
  const w = 310, h = 150, s = 96 / G.SYMBOL_H;
  const svg = G.svgDoc(w, h, `<rect width="${w}" height="${h}" fill="${C.ink}"/>` + G.symbolColor({ x: (w - G.SYMBOL_W * s) / 2, y: (h - G.SYMBOL_H * s) / 2, scale: s, night: true }));
  await renderSvg(svg, w, h, path.join(ICONS, "mstile-310x150.png"));
}
// favicon.ico multi-risoluzione (16/32/48)
execFileSync("convert", [
  path.join(ICONS, "favicon-16x16.png"),
  path.join(ICONS, "favicon-32x32.png"),
  path.join(ICONS, "favicon-48x48.png"),
  path.join(ICONS, "favicon.ico"),
]);
// favicon SVG (scalabile, adattivo al tema del browser)
const faviconSvg = iconSvg(64, { simple: true, radius: 14 });
write(path.join(ICONS, "favicon.svg"), faviconSvg);
// Safari pinned tab: monocromatico nero, Safari applica il colore da `color`
write(path.join(ICONS, "safari-pinned-tab.svg"), G.svgDoc(G.SYMBOL_W, G.SYMBOL_H, G.symbolMono({ color: "#000000" })));
write(
  path.join(ICONS, "site.webmanifest"),
  JSON.stringify(
    {
      name: "Costanorama — Agriturismo & Residenze",
      short_name: "Costanorama",
      icons: [
        { src: "/icons/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
      theme_color: C.ink,
      background_color: C.calce,
      display: "standalone",
    },
    null,
    2
  )
);
write(
  path.join(ICONS, "browserconfig.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<browserconfig><msapplication><tile>
<square70x70logo src="/icons/mstile-70x70.png"/>
<square150x150logo src="/icons/mstile-150x150.png"/>
<square310x310logo src="/icons/mstile-310x310.png"/>
<wide310x150logo src="/icons/mstile-310x150.png"/>
<TileColor>${C.ink}</TileColor>
</tile></msapplication></browserconfig>
`
);
write(
  path.join(ICONS, "LEGGIMI-snippet-head.html"),
  `<!-- Costanorama · snippet <head> per qualsiasi piattaforma -->
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="mask-icon" href="/safari-pinned-tab.svg" color="${C.ral5024}">
<link rel="manifest" href="/site.webmanifest">
<meta name="msapplication-config" content="/browserconfig.xml">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="${C.calce}">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${C.notte}">
`
);

// ---------------------------------------------------------------------------
// 4. Grafiche social (Open Graph, profili, cover)
// ---------------------------------------------------------------------------
const fontUrl = (f) => "data:font/ttf;base64," + fs.readFileSync(path.join(root, "brand/fonts", f)).toString("base64");
const fontFace = `
@font-face{font-family:"Fraunces";src:url("${fontUrl("Fraunces-Regular.ttf")}")}
@font-face{font-family:"Fraunces";font-weight:300;src:url("${fontUrl("Fraunces-Light.ttf")}")}
@font-face{font-family:"Fraunces";font-style:italic;src:url("${fontUrl("Fraunces-RegularItalic.ttf")}")}
@font-face{font-family:"Manrope";font-weight:500;src:url("${fontUrl("Manrope-500.ttf")}")}
@font-face{font-family:"Manrope";font-weight:600;src:url("${fontUrl("Manrope-600.ttf")}")}`;

/** Paesaggio di colline stratificate a tutta larghezza (motivo grafico del brand). */
function landscape(w, h, { night = false, horizon = 0.66, sun = [0.84, 0.2] } = {}) {
  const sky = night
    ? `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.notte}"/><stop offset="1" stop-color="${C.cypress}"/></linearGradient>`
    : `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.calce}"/><stop offset="0.62" stop-color="#F6E2CB"/><stop offset="1" stop-color="#EFC9A0"/></linearGradient>`;
  const band = (1 - horizon) / 3;
  const y = (k) => h * (horizon + band * k);
  const hill = (k, amp, fill, op = 1) => {
    const a = h * amp;
    return `<path d="M0 ${y(k)} C${w * 0.18} ${y(k) - a} ${w * 0.38} ${y(k) - a * 0.9} ${w * 0.56} ${y(k) - a * 0.2} S${w * 0.86} ${y(k) + a * 0.25} ${w} ${y(k) - a * 0.55} V${h} H0Z" fill="${fill}" opacity="${op}"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none">
<defs>${sky}</defs>
<rect width="${w}" height="${h}" fill="url(#sky)"/>
<circle cx="${w * sun[0]}" cy="${h * sun[1]}" r="${Math.min(w, h) * 0.055}" fill="${night ? C.azzurro : C.miele}" opacity="${night ? 0.8 : 0.9}"/>
${hill(0, 0.07, night ? C.hillDeep : C.hillMid)}
${hill(1, 0.06, night ? C.cypress : C.ral5024)}
${hill(2, 0.05, night ? C.notte : C.hillDeep)}
</svg>`;
}

const logoNeg = svgFiles["logo-verticale-colori-negativo"].svg;
const logoPos = svgFiles["logo-verticale-colori"].svg;
const logoHPos = svgFiles["logo-orizzontale-colori"].svg;
const sized = (svg, width) => svg.replace(/width="[\d.]+" height="[\d.]+"/, `width="${width}"`);

const SOCIAL = path.join(KIT, "04-social");
const socialHtml = (w, h, inner, { night = false, horizon, sun } = {}) => `<!doctype html><html><head><style>${fontFace}
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;font-family:Manrope}
.bg{position:absolute;inset:0}.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${h * 0.04}px}
.tag{font-family:"Fraunces";font-style:italic;color:${night ? C.miele : C.cotto};font-size:${Math.round(h * 0.07)}px;letter-spacing:.01em}
.kicker{font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:${night ? C.azzurro : C.ral5024Deep};font-size:${Math.max(12, Math.round(h * 0.024))}px}
</style></head><body><div class="bg">${landscape(w, h, { night, horizon, sun })}</div><div class="c">${inner}</div></body></html>`;

// Open Graph 1200×630 (Facebook, LinkedIn, WhatsApp, iMessage, Slack…)
await renderHtml(
  socialHtml(1200, 630, `<div style="margin-top:-150px">${sized(logoPos, 440)}</div><div class="tag">A perdita d’occhio.</div>`, { horizon: 0.74, sun: [0.86, 0.22] }),
  1200, 630, path.join(SOCIAL, "open-graph-1200x630.png")
);
await renderHtml(
  socialHtml(1200, 630, `<div style="margin-top:-150px">${sized(logoNeg, 440)}</div><div class="tag">A perdita d’occhio.</div>`, { night: true, horizon: 0.74, sun: [0.86, 0.22] }),
  1200, 630, path.join(SOCIAL, "open-graph-notte-1200x630.png")
);
// Profilo (Instagram, Facebook, WhatsApp Business, Google Business) — safe-area circolare
for (const [name, bg, sym] of [
  ["profilo-1080-inchiostro.png", C.ink, "color"],
  ["profilo-1080-calce.png", C.calce, "color"],
]) {
  const s = 1080, k = (s * 0.5) / Math.max(G.SYMBOL_W, G.SYMBOL_H);
  const svg = G.svgDoc(s, s, `<rect width="${s}" height="${s}" fill="${bg}"/>` + G.symbolColor({ x: (s - G.SYMBOL_W * k) / 2, y: (s - G.SYMBOL_H * k) / 2, scale: k, night: bg === C.ink }));
  await renderSvg(svg, s, s, path.join(SOCIAL, name));
  void sym;
}
// Cover
await renderHtml(socialHtml(1640, 624, `<div style="margin-top:-110px">${sized(logoHPos, 560)}</div>`, { horizon: 0.7, sun: [0.86, 0.24] }), 1640, 624, path.join(SOCIAL, "facebook-cover-1640x624.png"));
await renderHtml(socialHtml(1584, 396, `<div style="margin-top:-70px">${sized(logoHPos, 420)}</div>`, { horizon: 0.72, sun: [0.86, 0.26] }), 1584, 396, path.join(SOCIAL, "linkedin-banner-1584x396.png"));
await renderHtml(socialHtml(1500, 500, `<div style="margin-top:-80px">${sized(logoHPos, 460)}</div>`, { horizon: 0.72, sun: [0.86, 0.24] }), 1500, 500, path.join(SOCIAL, "x-twitter-header-1500x500.png"));
await renderHtml(socialHtml(1080, 1920, `<div style="margin-top:-300px">${sized(logoPos, 720)}</div><div class="tag" style="font-size:84px">A perdita d’occhio.</div><div class="kicker" style="font-size:26px">Agriturismo &amp; Residenze</div>`, { horizon: 0.72, sun: [0.8, 0.1] }), 1080, 1920, path.join(SOCIAL, "instagram-story-1080x1920.png"));
// Firma email 600×160 (retina 2×)
{
  const html = `<!doctype html><html><head><style>${fontFace}html,body{margin:0;background:#fff;font-family:Manrope}
  .w{display:flex;align-items:center;gap:28px;padding:22px 26px;width:1200px;height:320px;box-sizing:border-box}
  .r{border-left:2px solid ${C.pietra};padding-left:28px;color:${C.ink};font-size:26px;line-height:1.5}
  .r b{font-family:"Fraunces";font-weight:400;font-size:40px;display:block}
  .r span{color:${C.ral5024Deep};letter-spacing:.2em;text-transform:uppercase;font-size:18px;font-weight:600}</style></head>
  <body><div class="w">${sized(svgFiles["logo-verticale-colori"].svg, 270)}<div class="r"><b>Nome Cognome</b><span>Ospitalità · Costanorama</span><br>+39 000 000 0000 · info@costanorama.it</div></div></body></html>`;
  await renderHtml(html, 1200, 320, path.join(SOCIAL, "firma-email-600x160@2x.png"));
}

// ---------------------------------------------------------------------------
// 5. Asset per il sito Next.js
// ---------------------------------------------------------------------------
const pub = (p) => path.join(root, "public", p);
mk(pub("icons"));
mk(pub("brand"));
for (const f of [
  "android-chrome-192x192.png",
  "android-chrome-512x512.png",
  "maskable-icon-192x192.png",
  "maskable-icon-512x512.png",
  "mstile-70x70.png",
  "mstile-150x150.png",
  "mstile-310x310.png",
  "mstile-310x150.png",
  "favicon-96x96.png",
]) {
  fs.copyFileSync(path.join(ICONS, f), pub(`icons/${f}`));
}
fs.copyFileSync(path.join(ICONS, "safari-pinned-tab.svg"), pub("safari-pinned-tab.svg"));
fs.copyFileSync(path.join(ICONS, "browserconfig.xml"), pub("browserconfig.xml"));
fs.copyFileSync(path.join(ICONS, "favicon.ico"), path.join(root, "src/app/favicon.ico"));
fs.copyFileSync(path.join(ICONS, "favicon.svg"), path.join(root, "src/app/icon.svg"));
fs.copyFileSync(path.join(ICONS, "apple-touch-icon.png"), path.join(root, "src/app/apple-icon.png"));
fs.copyFileSync(path.join(SOCIAL, "open-graph-1200x630.png"), path.join(root, "src/app/opengraph-image.png"));
fs.copyFileSync(path.join(SOCIAL, "open-graph-1200x630.png"), path.join(root, "src/app/twitter-image.png"));
for (const n of ["simbolo-colori", "simbolo-mono-inchiostro", "logo-orizzontale-colori", "logo-orizzontale-colori-negativo"]) {
  fs.copyFileSync(path.join(KIT, svgFiles[n].dir, "svg", `${n}.svg`), pub(`brand/${n}.svg`));
}
// Logo per le email transazionali (200 px di larghezza, reso a 2×).
{
  const f = svgFiles["logo-orizzontale-colori"];
  const W = 480, H = Math.round((W * f.h) / f.w / 2) * 2;
  await renderSvg(f.svg, W, H, pub("brand/email-logo.png"), { background: "#FFFFFF" });
  console.log(`email-logo.png: ${W / 2}×${H / 2} (CSS px)`);
}
// Geometria del marchio per i componenti React (una sola fonte di verità).
{
  const r2 = (d) => d.replace(/(\d+\.\d\d)\d+/g, "$1");
  const wm = G.wordmark({ capHeight: 40, descriptor: false });
  const d = r2(wm.svg.match(/d="([^"]+)"/)[1]);
  const M = (m) => `{ w: ${m.w}, h: ${m.h}, c: "${r2(m.c)}", n: "${r2(m.n)}", sun: ${JSON.stringify(m.sun)} }`;
  write(
    path.join(root, "src/components/brand/marks.generated.ts"),
    `// File generato da scripts/brand/build.mjs (npm run brand): non modificare a mano.
/** Monogramma C + N: riquadro nativo ${G.SYMBOL_W} × ${G.SYMBOL_H}. */
export const MONOGRAM = ${M(G.MONOGRAM)} as const;
/** Taglio pesante per le piccole misure (≤ 48 px). */
export const MONOGRAM_SMALL = ${M(G.MONOGRAM_SMALL)} as const;
/** COSTANORAMA in tracciati (Fraunces Wordmark, tracking ${G.WORDMARK_TRACKING} em, maiuscole alte 40). */
export const WORDMARK = { w: ${G.round(wm.width)}, h: 40, d: "${d}" } as const;
`
  );
}
// Il kit scaricabile dal backoffice viene generato in un secondo momento (zip).

await browser.close();
console.log("Brand kit generato in", path.relative(root, KIT));
