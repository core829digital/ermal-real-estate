// Costanorama — generatore del PDF "Linee guida del marchio".
// Legge token e kit (`npm run brand` prima), compone un documento HTML A4
// orizzontale e lo stampa in PDF con Chromium (Playwright).
//   npm run brand:guide  →  brand/Costanorama-Linee-guida-marchio.pdf

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { tokens } from "./geometry.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const KIT = path.join(root, "brand/kit");
const TMP = path.join(root, "brand/.tmp");
const OUT = path.join(root, "brand/Costanorama-Linee-guida-marchio.pdf");
fs.mkdirSync(TMP, { recursive: true });

const C = tokens.colors;
const f = (p) => pathToFileURL(path.join(root, p)).href;
const kit = (p) => pathToFileURL(path.join(KIT, p)).href;

// ── colore: contrasto WCAG e CMYK indicativo ─────────────────────────────────
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const contrast = (a, b) => {
  const [x, y] = [lum(rgbOf(a)), lum(rgbOf(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const cmyk = ([r, g, b]) => {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return [0, 0, 0, 100];
  return [(1 - R - k) / (1 - k), (1 - G - k) / (1 - k), (1 - B - k) / (1 - k), k].map((v) => Math.round(v * 100));
};

const SWATCHES = [
  { key: "ral5024", ral: "RAL 5024 Pastellblau", big: true },
  { key: "azzurro", ral: "Azzurro pastellato (ciano)", big: true },
  { key: "ral5024Deep", ral: "Derivato RAL 5024" },
  { key: "azzurroMist", ral: "Derivato ciano" },
  { key: "hillMid", ral: "Derivato" },
  { key: "hillDeep", ral: "Derivato" },
  { key: "cypress", ral: "Derivato" },
  { key: "ink", ral: "Neutro" },
  { key: "notte", ral: "Neutro" },
  { key: "calce", ral: "Neutro" },
  { key: "pietra", ral: "Neutro" },
  { key: "cotto", ral: "Accento caldo" },
  { key: "miele", ral: "Accento caldo" },
];

const PAIRS = [
  ["ink", "calce", "Testo principale su fondo chiaro"],
  ["ral5024Deep", "calce", "Link, titoli accentati"],
  ["ink", "azzurro", "Testo su ciano pastello e Bruma"],
  ["ink", "ral5024", "Testo su RAL 5024 (pulsanti, bande)"],
  ["azzurro", "notte", "Accenti su Dark Mode"],
  ["calce", "notte", "Testo su Dark Mode"],
  ["cotto", "calce", "Corsivi emotivi, dettagli caldi"],
  ["miele", "notte", "Accenti caldi su Dark Mode"],
  ["ral5024", "calce", "Solo elementi grafici / testo grande"],
];
const level = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA grande" : "Solo decorativo");

// ── pagine ───────────────────────────────────────────────────────────────────
let n = 0;
const page = (body, { cls = "", foot = true } = {}) => {
  n += 1;
  return `<section class="page ${cls}">${body}${foot ? `<footer><span>COSTANORAMA · Linee guida del marchio · v1.2</span><span>${String(n).padStart(2, "0")}</span></footer>` : ""}</section>`;
};
const head = (eyebrow, title) => `<p class="eyebrow">${eyebrow}</p><h2>${title}</h2>`;

const cover = page(
  `<div class="cover">
    <div class="cover-left">
      <img src="${kit("01-logo/svg/logo-verticale-colori.svg")}" class="cover-logo" alt="">
    </div>
    <div class="cover-right">
      <p class="eyebrow">Brand book · v1.2 · Dicembre 2026</p>
      <h1>Linee guida<br><em>del marchio.</em></h1>
      <p class="lead">Nome, simbolo, colori, tipografia e regole d'uso del marchio COSTANORAMA, agriturismo &amp; residenze a Costallaia, Toscana.</p>
      <p class="small">Progettato da CORE829 SRL per il cliente.</p>
    </div>
  </div>`,
  { cls: "sky", foot: false }
);

const name = page(
  `${head("01 · Il nome", "Una sola parola,<br><em>un solo orizzonte.</em>")}
  <div class="etym">
    <div><span class="strong">COSTA</span><span class="ghost">LLAIA</span></div>
    <div class="plus">+</div>
    <div><span class="ghost">PA</span><span class="strong">NORAMA</span></div>
    <div class="plus">=</div>
    <div class="result">COSTANORAMA</div>
  </div>
  <div class="cols3">
    <div><h3>Origine</h3><p>Il nome fonde il luogo, <strong>Costallaia</strong>, con la promessa dell'esperienza, il <strong>panorama</strong>. Si scrive sempre come parola unica: mai «Costa Norama», «Costa-Norama» o «Costallaia Panorama».</p></div>
    <div><h3>Payoff</h3><p class="quote">A perdita d'occhio.</p><p>Descrittore: <strong>AGRITURISMO &amp; RESIDENZE</strong>. Il payoff accompagna il marchio in comunicazione, mai dentro il logo.</p></div>
    <div><h3>Tono di voce</h3><p>Calmo, essenziale, sensoriale. Frasi brevi, verbi concreti, nessun superlativo urlato. Si parla di luce, stagioni, tempo lento. Prima lingua: italiano; seconda: inglese.</p></div>
  </div>
  <div class="spelling">
    <div class="ok"><span>Sì</span><p class="serif">Costanorama</p><small>Nel testo corrente: iniziale maiuscola</small></div>
    <div class="ok"><span>Sì</span><p class="serif">COSTANORAMA</p><small>Nel logotipo e nei titoli in maiuscolo</small></div>
    <div class="ko"><span>No</span><p class="serif">CostaNorama · Costa Norama</p><small>Maiuscole interne, spazi, trattini</small></div>
    <div class="ko"><span>No</span><p class="serif">Costanorama®</p><small>Simboli di marchio prima della registrazione</small></div>
  </div>`
);

const symbol = page(
  `${head("02 · Il simbolo", "Due iniziali,<br><em>un paesaggio.</em>")}
  <div class="split">
    <div class="symbol-big"><img src="${kit("02-simbolo/svg/simbolo-colori.svg")}" alt=""></div>
    <ol class="anatomy">
      <li><strong>C + N</strong> — la C di COSTA e la N di NORAMA: la giuntura esatta in cui Costallaia e panorama diventano una parola sola.</li>
      <li><strong>La C</strong> — ampia e calligrafica, abbraccia come la costa della collina e come chi accoglie: è la casa.</li>
      <li><strong>La N</strong> — le sue aste tracciano due colline e la valle tra loro: il panorama, in RAL 5024 Profondo (ciano sui fondi scuri).</li>
      <li><strong>Il sole Miele</strong> — tramonta nella valle della N: la luce toscana, l'ora dorata in cui si arriva a casa.</li>
      <li><strong>Il disegno</strong> — Fraunces corsivo a contrasto alto, ridisegnato in tracciati: un gesto di penna, non un'icona.</li>
    </ol>
    <div class="symbol-small">
      <img src="${kit("02-simbolo/svg/simbolo-colori-piccole-misure.svg")}" alt="">
      <p><strong>Taglio piccole misure</strong><br>Sotto i 48 px (favicon, icone, barre di navigazione) si usa il disegno a peso maggiore: i filetti sottili restano visibili e il monogramma non si spezza.</p>
    </div>
  </div>`
);

const tile = (src, label, bg = C.calce.hex, cls = "") => `<figure class="tile ${cls}" style="background:${bg}"><img src="${kit(src)}" alt=""><figcaption>${label}</figcaption></figure>`;
const versions = page(
  `${head("03 · Versioni del logo", "Una famiglia,<br><em>ogni contesto.</em>")}
  <div class="tiles">
    ${tile("01-logo/svg/logo-orizzontale-colori.svg", "Orizzontale · colori (principale)", C.calce.hex, "wide")}
    ${tile("01-logo/svg/logo-verticale-colori.svg", "Verticale · colori", C.azzurroMist.hex)}
    ${tile("01-logo/svg/logo-orizzontale-colori-negativo.svg", "Orizzontale · negativo", C.ink.hex, "wide dark")}
    ${tile("01-logo/svg/logo-verticale-colori-negativo.svg", "Verticale · negativo", C.notte.hex, "dark")}
    ${tile("01-logo/svg/logo-orizzontale-mono-inchiostro.svg", "Monocromatico · inchiostro", "#FFFFFF", "wide")}
    ${tile("01-logo/svg/logo-orizzontale-mono-bianco.svg", "Monocromatico · bianco", C.ral5024.hex, "wide on-ral")}
    ${tile("01-logo/svg/logo-orizzontale-mono-ral5024.svg", "Monocromatico · RAL 5024", "#FFFFFF", "wide")}
    ${tile("01-logo/svg/wordmark-inchiostro.svg", "Solo logotipo", C.pietra.hex, "wide")}
  </div>
  <p class="note">Usare sempre i file originali del kit (SVG per digitale e stampa, PNG per strumenti che non leggono il vettoriale). La versione monocromatica serve per incisioni, timbri, ricami e stampa a un colore.</p>`
);

const clear = page(
  `${head("04 · Area di rispetto e dimensioni minime", "Lasciare respirare<br><em>il marchio.</em>")}
  <div class="split2">
    <div class="clear-demo">
      <div class="clear-box">
        <img src="${kit("01-logo/svg/logo-orizzontale-colori.svg")}" alt="">
        <i class="x t">x</i><i class="x b">x</i><i class="x l">x</i><i class="x r">x</i>
      </div>
      <p class="caption"><strong>x</strong> = altezza della lettera N del monogramma. Attorno al logo nessun altro elemento entro <strong>1x</strong> su ogni lato.</p>
    </div>
    <table class="data">
      <thead><tr><th>Versione</th><th>Digitale (min.)</th><th>Stampa (min.)</th></tr></thead>
      <tbody>
        <tr><td>Logo orizzontale</td><td>180 px di larghezza</td><td>40 mm</td></tr>
        <tr><td>Logo verticale</td><td>120 px di larghezza</td><td>28 mm</td></tr>
        <tr><td>Monogramma · completo</td><td>48 px di altezza</td><td>12 mm</td></tr>
        <tr><td>Monogramma · piccole misure</td><td>16 px di altezza</td><td>5 mm</td></tr>
        <tr><td>Solo logotipo</td><td>140 px di larghezza</td><td>32 mm</td></tr>
      </tbody>
    </table>
  </div>`
);

const sw = (s) => {
  const c = C[s.key];
  const [cc, m, y, k] = cmyk(c.rgb);
  const onDark = lum(c.rgb) < 0.25;
  return `<div class="sw ${s.big ? "big" : ""}" style="background:${c.hex};color:${onDark ? "#F5F2EC" : "#10222C"}">
    <p class="sw-name">${c.name}</p>
    <dl><dt>HEX</dt><dd>${c.hex}</dd><dt>RGB</dt><dd>${c.rgb.join(" ")}</dd><dt>CMYK*</dt><dd>${cc} ${m} ${y} ${k}</dd></dl>
    <p class="sw-role">${c.role}</p>
  </div>`;
};
const colors = page(
  `${head("05 · Colori", "RAL 5024 e ciano,<br><em>nella luce di Toscana.</em>")}
  <div class="swatches">${SWATCHES.map(sw).join("")}</div>
  <div class="ratio"><span style="flex:50;background:${C.calce.hex}">Travertino 50%</span><span style="flex:18;background:${C.ink.hex};color:#fff">Inchiostro 18%</span><span style="flex:14;background:${C.ral5024.hex};color:#10222C">RAL 5024 14%</span><span style="flex:8;background:${C.azzurro.hex}">Ciano 8%</span><span style="flex:6;background:${C.cotto.hex};color:#fff">Cotto 6%</span><span style="flex:4;background:${C.miele.hex}">4%</span></div>
  <p class="note">* CMYK indicativo, calcolato senza profilo colore: per la stampa far verificare allo stampatore con profilo FOGRA39 / ISO Coated v2. Il RAL 5024 è uno standard di vernici: i valori HEX sono la sua resa a schermo. Per insegne, facciate e arredi usare il riferimento RAL originale.</p>`
);

const access = page(
  `${head("06 · Accessibilità", "Contrasti verificati<br><em>WCAG 2.2.</em>")}
  <table class="data contrast">
    <thead><tr><th>Esempio</th><th>Testo</th><th>Fondo</th><th>Rapporto</th><th>Livello</th><th>Uso</th></tr></thead>
    <tbody>${PAIRS.map(([fg, bg, use]) => {
      const r = contrast(C[fg].hex, C[bg].hex);
      return `<tr><td><span class="chip" style="color:${C[fg].hex};background:${C[bg].hex}">Aa</span></td><td>${C[fg].name}</td><td>${C[bg].name}</td><td class="num">${r.toFixed(2)}:1</td><td><span class="lvl ${r >= 4.5 ? "ok" : r >= 3 ? "mid" : "ko"}">${level(r)}</span></td><td>${use}</td></tr>`;
    }).join("")}</tbody>
  </table>
  <p class="note">Il RAL 5024 puro su fondi chiari non raggiunge il contrasto AA per il testo normale: per testi e link si usa sempre il <strong>RAL 5024 Profondo</strong>. Il ciano pastello è un colore di superficie e di accento su fondi scuri, mai per testi su fondo chiaro. Cotto e Miele sono accenti caldi di supporto: non sostituiscono mai i colori del marchio nel logo.</p>`
);

const type = page(
  `${head("07 · Tipografia", "Un serif da paesaggio,<br><em>un sans da ospitalità.</em>")}
  <div class="type">
    <div>
      <p class="type-name">Fraunces</p>
      <p class="type-sample serif">Aa Bb Cc<br><em>A perdita d'occhio.</em></p>
      <p>Titoli e citazioni: serif "morbido" (asse SOFT al massimo), curve piene e calde. Pesi 300–600 con taglio ottico automatico, Regular e Italic; interlinea stretta, il corsivo marca la parola emotiva. Il marchio usa tagli dedicati dello stesso carattere: <strong>Wordmark</strong> (tondo 300, SOFT 0, spaziatura 0.16 em) per il logotipo e <strong>Monogram</strong> (corsivo 420, SOFT 0) per le iniziali, entrambi già convertiti in tracciati.</p>
    </div>
    <div>
      <p class="type-name">Manrope</p>
      <p class="type-sample sans">Aa Bb Cc 0123<br><span class="w4">Regular</span> <span class="w5">Medium</span> <span class="w6">Semibold</span> <span class="w7">Bold</span></p>
      <p>Testi, interfaccia, numeri e prezzi (cifre tabellari). Etichette in maiuscolo con spaziatura ampia (0.2–0.3 em) e peso Semibold.</p>
    </div>
  </div>
  <div class="scale">
    <p class="serif" style="font-size:44pt">Display 72–120 px</p>
    <p class="serif" style="font-size:26pt">Titolo di sezione 48–64 px</p>
    <p class="sans" style="font-size:13pt">Testo corrente 16–18 px, interlinea 1.6</p>
    <p class="sans eyebrow-demo">ETICHETTA · 11–12 PX · TRACKING 0.24 EM</p>
  </div>
  <p class="note">Entrambi i caratteri sono distribuiti con licenza SIL Open Font License 1.1 (gratuiti anche per uso commerciale). File e licenze in <code>brand/fonts</code>.</p>`
);

const icons = page(
  `${head("08 · Icone per dispositivi", "Riconoscibile<br><em>anche a 16 pixel.</em>")}
  <div class="icons">
    ${[["03-icone-dispositivi/ios-app-store-1024.png", "iOS / App Store 1024"], ["03-icone-dispositivi/android-chrome-512x512.png", "Android 512"], ["03-icone-dispositivi/maskable-icon-512x512.png", "Android maskable"], ["03-icone-dispositivi/macos-dock-1024.png", "macOS Dock"], ["03-icone-dispositivi/apple-touch-icon.png", "Apple touch 180"], ["03-icone-dispositivi/favicon-48x48.png", "Favicon 48"], ["03-icone-dispositivi/favicon-32x32.png", "Favicon 32"], ["03-icone-dispositivi/favicon-16x16.png", "Favicon 16"]]
      .map(([s, l], i) => `<figure><img src="${kit(s)}" style="width:${[88, 80, 80, 88, 60, 48, 32, 16][i]}px" alt=""><figcaption>${l}</figcaption></figure>`)
      .join("")}
  </div>
  <div class="cols3">
    <div><h3>Web</h3><p>favicon.ico (16/32/48), favicon.svg, PNG 16–96, safari-pinned-tab.svg, site.webmanifest. Snippet pronto in <code>LEGGIMI-snippet-head.html</code>.</p></div>
    <div><h3>Mobile</h3><p>Apple touch icon 152/167/180, Android 192/512, icone maskable con area di sicurezza per i ritagli circolari.</p></div>
    <div><h3>Desktop</h3><p>Icona macOS 1024 con margini Apple, tile Windows 70/150/310 e browserconfig.xml.</p></div>
  </div>`
);

const social = page(
  `${head("09 · Social e condivisione", "Lo stesso orizzonte,<br><em>ovunque.</em>")}
  <div class="social">
    <figure class="og a"><img src="${kit("04-social/open-graph-1200x630.png")}" alt=""><figcaption>Open Graph 1200×630 · giorno</figcaption></figure>
    <figure class="og b"><img src="${kit("04-social/open-graph-notte-1200x630.png")}" alt=""><figcaption>Open Graph 1200×630 · notte</figcaption></figure>
    <figure class="story"><img src="${kit("04-social/instagram-story-1080x1920.png")}" alt=""><figcaption>Story 1080×1920</figcaption></figure>
    <div class="stack">
      <figure><img src="${kit("04-social/linkedin-banner-1584x396.png")}" alt=""><figcaption>LinkedIn 1584×396</figcaption></figure>
      <figure class="sig"><img src="${kit("04-social/firma-email-600x160@2x.png")}" alt=""><figcaption>Firma email 600×160</figcaption></figure>
    </div>
    <figure class="fb"><img src="${kit("04-social/facebook-cover-1640x624.png")}" alt=""><figcaption>Facebook 1640×624</figcaption></figure>
  </div>`
);

const logoH = kit("01-logo/svg/logo-orizzontale-colori.svg");
const dd = (ok, inner, label, bg = C.calce.hex) => `<figure class="dd ${ok ? "do" : "dont"}"><div class="dd-box" style="background:${bg}">${inner}</div><figcaption><span>${ok ? "Sì" : "No"}</span>${label}</figcaption></figure>`;
const dos = page(
  `${head("10 · Usi corretti e scorretti", "Poche regole,<br><em>sempre rispettate.</em>")}
  <div class="dds">
    ${dd(true, `<img src="${logoH}" alt="">`, "Su Calce o bianco, versione a colori")}
    ${dd(true, `<img src="${kit("01-logo/svg/logo-orizzontale-colori-negativo.svg")}" alt="">`, "Su Notte o Inchiostro, versione negativa", C.notte.hex)}
    ${dd(true, `<img src="${kit("01-logo/svg/logo-orizzontale-mono-bianco.svg")}" alt="">`, "Su foto, mono bianco con velatura scura", `linear-gradient(rgba(10,22,29,.55),rgba(10,22,29,.55)), url(${f("public/images/territorio-campi.jpg")}) center/cover`)}
    ${dd(true, `<img src="${kit("01-logo/svg/logo-orizzontale-mono-inchiostro.svg")}" alt="">`, "Stampa a un colore: mono inchiostro", "#FFFFFF")}
    ${dd(false, `<img src="${logoH}" style="transform:scaleX(1.45)" alt="">`, "Deformare o comprimere")}
    ${dd(false, `<img src="${logoH}" style="filter:hue-rotate(150deg) saturate(2.2)" alt="">`, "Ricolorare fuori palette")}
    ${dd(false, `<img src="${logoH}" style="transform:rotate(-12deg)" alt="">`, "Ruotare o inclinare")}
    ${dd(false, `<img src="${logoH}" style="filter:drop-shadow(4px 6px 3px rgba(0,0,0,.55))" alt="">`, "Ombre, contorni, effetti")}
    ${dd(false, `<img src="${logoH}" alt="">`, "Su foto senza velatura", `url(${f("public/images/territorio-campi.jpg")}) center/cover`)}
    ${dd(false, `<span class="fake">Costa Norama</span>`, "Separare o riscrivere il nome")}
    ${dd(false, `<img src="${kit("01-logo/svg/logo-orizzontale-colori.svg")}" alt="">`, "A colori su RAL 5024", C.ral5024.hex)}
    ${dd(false, `<img src="${logoH}" style="width:28%" alt="">`, "Sotto la dimensione minima")}
  </div>`
);

const screens = fs.existsSync(path.join(root, "brand/guide/screens")) ? fs.readdirSync(path.join(root, "brand/guide/screens")).filter((x) => x.endsWith(".jpg")).sort() : [];
const apps = page(
  `${head("11 · Applicazioni", "Il marchio<br><em>nel sito.</em>")}
  <div class="screens">${screens.map((s) => `<figure><img src="${f(`brand/guide/screens/${s}`)}" alt=""><figcaption>${s.replace(/^\d+-|\.jpg$/g, "").replace(/-/g, " ")}</figcaption></figure>`).join("")}</div>`
);

const content = page(
  `${head("12 · Contenuto del kit", "Tutto pronto<br><em>per l'uso.</em>")}
  <div class="cols3 tree">
    <div><h3>01-logo</h3><p>Orizzontale, verticale e logotipo: colori, negativo, mono inchiostro, mono bianco, mono RAL 5024, logotipo travertino. SVG + PNG 512/1024/2048 px con trasparenza.</p></div>
    <div><h3>02-simbolo</h3><p>Monogramma C + N: colori, negativo, taglio piccole misure e monocromatico. SVG + PNG 512/1024/2048 px.</p></div>
    <div><h3>03-icone-dispositivi</h3><p>Favicon, iOS, Android (anche maskable), macOS, Windows, manifest e snippet HTML.</p></div>
    <div><h3>04-social</h3><p>Open Graph giorno/notte, story, banner LinkedIn e Facebook, firma email.</p></div>
    <div><h3>fonts</h3><p>Fraunces e Manrope (TTF) con licenze OFL.</p></div>
    <div><h3>tokens.json</h3><p>Valori ufficiali di colori e caratteri: fonte unica per sito, kit e questo documento.</p></div>
  </div>
  <div class="sign">
    <img src="${kit("02-simbolo/svg/simbolo-colori.svg")}" alt="">
    <p><strong>CORE829 SRL</strong><br>Sviluppo software, marketing e servizi digitali<br>Documento v1.2 · Dicembre 2026</p>
  </div>`
);

const fontFace = (fam, file, weight = 400, style = "normal") => `@font-face{font-family:"${fam}";src:url("${f(`brand/fonts/${file}`)}");font-weight:${weight};font-style:${style}}`;
const css = `
${fontFace("IS", "Fraunces-Regular.ttf")}${fontFace("IS", "Fraunces-RegularItalic.ttf", 400, "italic")}
${[400, 500, 600, 700].map((w) => fontFace("MR", `Manrope-${w}.ttf`, w)).join("")}
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:MR,sans-serif;color:${C.ink.hex};font-size:10.5pt;line-height:1.55}
.page{width:297mm;height:210mm;padding:18mm 20mm 16mm;background:${C.calce.hex};position:relative;overflow:hidden;page-break-after:always;display:flex;flex-direction:column}
.page.sky{background:linear-gradient(170deg,${C.calce.hex} 0%,#F6E2CB 60%,#EFC9A0 100%)}
footer{position:absolute;left:20mm;right:20mm;bottom:8mm;display:flex;justify-content:space-between;font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:#5a6970}
.eyebrow{font-size:8pt;font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:${C.ral5024Deep.hex};margin-bottom:4mm}
h1,h2,.serif,.quote,.result,.type-name{font-family:IS,serif;font-weight:400}
h1{font-size:64pt;line-height:.98;letter-spacing:-.01em}
h2{font-size:34pt;line-height:1;letter-spacing:-.005em;margin-bottom:9mm}
h1 em,h2 em{color:${C.cotto.hex}}
h3{font-size:9pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin-bottom:2mm}
.lead{font-size:14pt;line-height:1.5;max-width:120mm;margin-top:8mm;color:#2c3e48}
.small{margin-top:6mm;font-size:9pt;color:#4a5a63}
.note{margin-top:auto;font-size:8.5pt;color:#4a5a63;max-width:230mm;padding-bottom:4mm}
code{font-size:8.5pt;background:rgba(16,34,44,.06);padding:.2mm 1.2mm;border-radius:1mm}
.cover{display:grid;grid-template-columns:1fr 1.15fr;align-items:center;height:100%;gap:16mm}
.cover-left{display:grid;place-items:center;height:100%;border-right:.3mm solid rgba(16,34,44,.12)}
.cover-logo{width:92mm}
.etym{display:flex;align-items:baseline;gap:7mm;font-family:IS,serif;font-size:40pt;margin:2mm 0 12mm;flex-wrap:wrap}
.etym .ghost{color:rgba(16,34,44,.22)}.etym .plus{color:${C.ral5024.hex}}
.etym .result{color:${C.ral5024Deep.hex}}
.spelling{margin-top:auto;margin-bottom:6mm;display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}
.spelling div{border-top:.4mm solid ${C.ink.hex};padding-top:3mm}
.spelling span{font-size:7pt;font-weight:700;padding:.5mm 2mm;border-radius:5mm}
.spelling .ok span{background:rgba(47,122,85,.15);color:#2f7a55}.spelling .ko span{background:rgba(180,65,47,.13);color:#b4412f}
.spelling p{font-size:17pt;margin:2mm 0 1mm;line-height:1.1}.spelling small{font-size:7.5pt;color:#4a5a63}
.cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:10mm}
.quote{font-size:22pt;line-height:1.1;margin-bottom:2mm;font-style:italic;color:${C.ral5024Deep.hex}}
.split{display:grid;grid-template-columns:62mm 1fr 62mm;gap:12mm;align-items:center;flex:1}
.symbol-big img{width:62mm}
.anatomy{list-style:none;counter-reset:a}
.anatomy li{counter-increment:a;padding:3mm 0 3mm 11mm;border-top:.3mm solid ${C.pietra.hex};position:relative}
.anatomy li::before{content:counter(a);position:absolute;left:0;top:2.6mm;width:7mm;height:7mm;border-radius:50%;background:${C.azzurro.hex};display:grid;place-items:center;font-size:8pt;font-weight:700}
.symbol-small{display:flex;flex-direction:column;gap:5mm;font-size:9pt}
.symbol-small img{width:14mm}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}
.tile{height:38mm;border-radius:4mm;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:4mm;border:.3mm solid rgba(16,34,44,.08)}
.tile img{max-height:22mm;max-width:88%}
.tile.wide img{max-height:16mm}
.tile figcaption{font-size:7.5pt;margin-top:3mm;color:#4a5a63}.tile.dark figcaption{color:#a8bac3}.tile.on-ral figcaption{color:#FFFFFF}
.split2{display:grid;grid-template-columns:1.2fr 1fr;gap:14mm;align-items:center;flex:1}
.clear-box{padding:13mm;border:.4mm dashed ${C.ral5024.hex};background:repeating-linear-gradient(45deg,rgba(96,147,172,.08) 0 2mm,transparent 2mm 4mm);display:inline-block}
.clear-box{position:relative}.x{position:absolute;font-style:normal;font-family:IS,serif;font-size:13pt;color:${C.ral5024Deep.hex}}.x.t{top:2.5mm;left:50%}.x.b{bottom:2.5mm;left:50%}.x.l{left:5mm;top:45%}.x.r{right:5mm;top:45%}
.clear-box img{width:110mm;display:block;background:${C.calce.hex}}
.caption{font-size:9pt;margin-top:4mm;color:#4a5a63;max-width:140mm}
table.data{width:100%;border-collapse:collapse;font-size:9.5pt}
table.data th{text-align:left;font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:#5a6970;font-weight:600;padding:2mm 3mm;border-bottom:.4mm solid ${C.ink.hex}}
table.data td{padding:2.6mm 3mm;border-bottom:.3mm solid ${C.pietra.hex}}
td.num{font-variant-numeric:tabular-nums;font-weight:600}
.chip{display:inline-grid;place-items:center;width:12mm;height:8mm;border-radius:2mm;font-family:IS,serif;font-size:15pt;border:.3mm solid rgba(16,34,44,.1)}
.lvl{font-size:7.5pt;font-weight:700;padding:.8mm 2.4mm;border-radius:10mm}
.lvl.ok{background:rgba(47,122,85,.14);color:#2f7a55}.lvl.mid{background:rgba(168,106,18,.14);color:#8a560c}.lvl.ko{background:rgba(180,65,47,.12);color:#b4412f}
.swatches{display:grid;grid-template-columns:repeat(6,1fr);grid-auto-rows:30mm;gap:3mm}
.sw{border-radius:3mm;padding:3mm;display:flex;flex-direction:column;font-size:7pt;line-height:1.35;border:.3mm solid rgba(16,34,44,.08)}
.sw.big{grid-column:span 3;grid-row:span 1}
.sw-name{font-weight:700;font-size:8pt;margin-bottom:1mm}
.sw dl{display:grid;grid-template-columns:auto 1fr;gap:0 2mm}.sw dt{opacity:.7}
.sw-role{margin-top:auto;opacity:.8}
.sw.big .sw-name{font-size:11pt}.sw.big{font-size:8.5pt}
.ratio{display:flex;height:9mm;border-radius:2mm;overflow:hidden;margin-top:5mm;font-size:7.5pt;font-weight:600;border:.3mm solid rgba(16,34,44,.08)}
.ratio span{display:flex;align-items:center;padding:0 3mm}
.type{display:grid;grid-template-columns:1fr 1fr;gap:14mm}
.type-name{font-size:12pt;color:${C.ral5024Deep.hex};margin-bottom:2mm}
.type-sample{font-size:38pt;line-height:1.05;margin-bottom:4mm}
.type-sample.sans{font-family:MR;font-size:30pt;font-weight:500}
.type-sample .w4,.type-sample .w5,.type-sample .w6,.type-sample .w7{font-size:13pt}
.w4{font-weight:400}.w5{font-weight:500}.w6{font-weight:600}.w7{font-weight:700}
.sans{font-family:MR}
.scale{margin-top:8mm;border-top:.3mm solid ${C.pietra.hex};padding-top:5mm;display:flex;flex-direction:column;gap:2mm}
.scale p{line-height:1.15}
.eyebrow-demo{font-size:8pt;font-weight:600;letter-spacing:.24em;color:${C.ral5024Deep.hex}}
.icons{display:flex;align-items:flex-end;gap:9mm;margin-bottom:12mm;padding:8mm;background:#fff;border-radius:4mm;border:.3mm solid rgba(16,34,44,.08)}
.icons figure{display:flex;flex-direction:column;align-items:center;gap:3mm}
.icons img{image-rendering:auto}
.icons figcaption{font-size:7pt;color:#4a5a63;white-space:nowrap}
.social{display:grid;grid-template-columns:1fr 1fr 31mm;grid-template-areas:"a b s" "k f s";gap:4mm 5mm;align-items:start}
.social .a{grid-area:a}.social .b{grid-area:b}.social .story{grid-area:s}.social .stack{grid-area:k;display:flex;flex-direction:column;gap:3mm}.social .fb{grid-area:f}
.social figure{display:flex;flex-direction:column;gap:1.5mm}
.social img{width:100%;border-radius:2mm;border:.3mm solid rgba(16,34,44,.08)}
.social .sig img{width:72%}
.social figcaption{font-size:7pt;color:#4a5a63}
.dds{display:grid;grid-template-columns:repeat(6,1fr);gap:4mm}
.dd-box{height:28mm;border-radius:3mm;display:grid;place-items:center;overflow:hidden;border:.3mm solid rgba(16,34,44,.08)}
.dd-box img{width:78%}
.dd figcaption{font-size:7.5pt;margin-top:1.8mm;line-height:1.3}
.dd figcaption span{display:inline-block;font-weight:700;margin-right:1.5mm;padding:0 1.8mm;border-radius:5mm;font-size:7pt}
.dd.do figcaption span{background:rgba(47,122,85,.15);color:#2f7a55}
.dd.dont figcaption span{background:rgba(180,65,47,.13);color:#b4412f}
.dd.dont .dd-box{position:relative}
.dd.dont .dd-box::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - .3mm),rgba(180,65,47,.75) calc(50% - .3mm),rgba(180,65,47,.75) calc(50% + .3mm),transparent calc(50% + .3mm))}
.fake{font-family:IS,serif;font-size:16pt;color:${C.ral5024Deep.hex}}
.screens{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.screens figure{display:flex;flex-direction:column;gap:1.5mm}
.screens img{width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top;border-radius:2.5mm;border:.3mm solid rgba(16,34,44,.1)}
.screens figcaption{font-size:7.5pt;color:#4a5a63;text-transform:capitalize}
.tree{grid-template-rows:auto auto;row-gap:7mm}
.sign{margin-top:auto;display:flex;gap:6mm;align-items:center;padding:6mm 0 6mm;border-top:.3mm solid ${C.pietra.hex};font-size:9pt}
.sign img{width:12mm}
`;

const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Costanorama · Linee guida del marchio</title><style>${css}</style></head>
<body>${[cover, name, symbol, versions, clear, colors, access, type, icons, social, dos, apps, content].join("\n")}</body></html>`;

const htmlPath = path.join(TMP, "guide.html");
fs.writeFileSync(htmlPath, html);

const { chromium } = require("playwright");
const browser = await chromium.launch();
const pg = await browser.newPage();
await pg.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
await pg.evaluate(() => document.fonts.ready);
await pg.pdf({ path: OUT, preferCSSPageSize: true, printBackground: true });
if (process.argv.includes("--preview")) {
  await pg.setViewportSize({ width: 1123, height: 794 });
  const count = await pg.locator(".page").count();
  for (let i = 0; i < count; i++) await pg.locator(".page").nth(i).screenshot({ path: path.join(TMP, `p${String(i + 1).padStart(2, "0")}.png`) });
}
await browser.close();
console.log(`PDF creato: ${path.relative(root, OUT)} (${n} pagine)`);
