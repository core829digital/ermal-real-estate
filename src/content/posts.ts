/**
 * Journal (blog) — contenuti strutturati e tipizzati.
 * Nessun HTML grezzo: ogni blocco è renderizzato da componenti React
 * (niente rischio XSS). In produzione può essere sostituito da un CMS.
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string; cite?: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "list"; items: string[] };

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  category: "Territorio" | "Tavola" | "Stagioni" | "Casa";
  date: string; // ISO
  readingMinutes: number;
  cover: { src: string; alt: string };
  body: Block[];
}

export const POSTS: Post[] = [
  {
    slug: "vendemmia-tra-le-colline",
    title: "Settembre, la vendemmia tra le colline",
    excerpt: "Quando i filari cambiano colore e l’aria profuma di mosto: come vivere la stagione più generosa dell’anno a Costallaia.",
    category: "Stagioni",
    date: "2026-09-04",
    readingMinutes: 5,
    cover: { src: "/images/territorio-vigneto.jpg", alt: "Filari di vigneto sulle colline toscane al tramonto" },
    body: [
      { type: "p", text: "C’è un momento, a fine estate, in cui le colline sembrano trattenere il respiro. Il caldo si fa più gentile, le giornate si accorciano di poco e nei filari si comincia a sentire un movimento diverso: cassette impilate, forbici, voci che si chiamano da un’esposizione all’altra." },
      { type: "h2", text: "Una giornata in vigna" },
      { type: "p", text: "Si parte presto, quando l’erba è ancora umida. La raccolta a mano è lenta e precisa: si scelgono i grappoli migliori, si lasciano quelli non ancora pronti. Gli ospiti che lo desiderano possono partecipare a una mattinata con i vignaioli della zona, seguita da un pranzo semplice sotto la pergola." },
      { type: "image", src: "/images/tavola-uva.jpg", alt: "Grappoli d’uva appena raccolti in una cassetta di legno", caption: "Uva appena raccolta: il profumo arriva prima del colore." },
      { type: "h2", text: "Cosa non perdere" },
      { type: "list", items: ["Una degustazione in cantina al tramonto", "La passeggiata tra i filari fino al belvedere", "Il primo olio nuovo, se l’autunno arriva in anticipo", "Una cena lunga, con i vini della collina di fronte"] },
      { type: "quote", text: "Il vino buono si fa prima in vigna, poi in cantina.", cite: "Detto contadino" },
      { type: "p", text: "Settembre è anche il mese perfetto per chi cerca silenzio: le piscine sono ancora tiepide, i sentieri liberi e la luce del pomeriggio dorata come in nessun’altra stagione." },
    ],
  },
  {
    slug: "olio-nuovo-frantoio",
    title: "L’olio nuovo e il rito del frantoio",
    excerpt: "Verde, pungente, appena franto: perché novembre è il mese più buono dell’anno e come assaggiarlo come si deve.",
    category: "Tavola",
    date: "2026-11-12",
    readingMinutes: 4,
    cover: { src: "/images/tavola-olio.jpg", alt: "Olio extravergine d’oliva versato su una fetta di pane" },
    body: [
      { type: "p", text: "Tra fine ottobre e novembre gli uliveti si riempiono di reti stese a terra e di scale appoggiate ai tronchi. È il tempo della brucatura, e del frantoio che lavora giorno e notte." },
      { type: "h2", text: "Come si assaggia l’olio nuovo" },
      { type: "list", items: ["Pane toscano sciocco, appena abbrustolito", "Un filo d’olio a crudo e un pizzico di sale", "Nessun’altra aggiunta: l’amaro e il piccante sono pregi"] },
      { type: "image", src: "/images/uliveto-cucina.jpg", alt: "Cucina rustica con bottiglie d’olio e pane", caption: "Nella cucina de L’Uliveto l’olio è sempre in tavola." },
      { type: "p", text: "Durante la stagione organizziamo visite al frantoio della zona: un’occasione per vedere da vicino la frangitura e portare a casa una bottiglia dell’annata." },
    ],
  },
  {
    slug: "borghi-da-vedere-nei-dintorni",
    title: "Cinque borghi da vedere nei dintorni",
    excerpt: "Pietra, torri e piazze silenziose: un itinerario lento per scoprire la Toscana che non sta sulle cartoline.",
    category: "Territorio",
    date: "2026-07-18",
    readingMinutes: 6,
    cover: { src: "/images/territorio-borgo.jpg", alt: "Strada di un borgo medievale toscano in pietra" },
    body: [
      { type: "p", text: "Uno dei piaceri di soggiornare in campagna è avere il tempo di perdersi. Basta lasciare l’auto fuori dalle mura e camminare senza meta: ogni borgo ha la sua piazza, la sua bottega, il suo belvedere." },
      { type: "h2", text: "Come organizzare la giornata" },
      { type: "p", text: "Il consiglio è uno solo: un borgo al mattino e uno al pomeriggio, con un pranzo lungo nel mezzo. Alla reception trovate la mappa con i percorsi che preferiamo, gli orari dei mercati settimanali e le trattorie di fiducia." },
      { type: "image", src: "/images/territorio-firenze.jpg", alt: "Vista dei tetti e della cupola di Firenze", caption: "Le città d’arte sono a portata di gita in giornata." },
      { type: "quote", text: "In Toscana anche la strada fa parte del viaggio." },
      { type: "p", text: "Per chi ama pedalare, le e-bike della struttura permettono di raggiungere i borghi vicini attraverso strade bianche e filari, senza fatica." },
    ],
  },
  {
    slug: "colazione-con-i-prodotti-dell-orto",
    title: "La colazione, con i prodotti dell’orto",
    excerpt: "Marmellate fatte in casa, frutta di stagione e pane del forno a legna: il primo momento della giornata, fatto con calma.",
    category: "Casa",
    date: "2026-05-22",
    readingMinutes: 3,
    cover: { src: "/images/tavola-fragole.jpg", alt: "Fragole fresche in una ciotola su un tavolo di legno" },
    body: [
      { type: "p", text: "La colazione a Costanorama segue le stagioni: fragole a maggio, pesche e fichi d’estate, mele e castagne in autunno. Quello che non viene dall’orto arriva dai produttori della zona." },
      { type: "list", items: ["Confetture fatte in casa", "Pane e dolci del forno a legna", "Formaggi e salumi del territorio", "Uova fresche e spremute"] },
      { type: "p", text: "D’estate la serviamo in terrazza, davanti alle colline: è il modo migliore per cominciare una giornata senza orari." },
    ],
  },
];

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug) ?? null;
export const sortedPosts = () => [...POSTS].sort((a, b) => b.date.localeCompare(a.date));
