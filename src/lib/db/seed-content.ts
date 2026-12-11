/** Contenuti iniziali delle residenze (modificabili dal backoffice). */
export interface SeedApartment {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  guests: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number;
  base: number;
  high: number;
  cleaning: number;
  minNights: number;
  amenities: string[];
  highlights: string[];
  photos: { src: string; alt: string }[];
}

const common = ["Wi-Fi in fibra", "Aria condizionata", "Riscaldamento a pavimento", "Biancheria di lino", "Set di cortesia naturale", "Parcheggio privato"];

export const SEED_APARTMENTS: SeedApartment[] = [
  {
    slug: "casale-panorama",
    name: "Casale Panorama",
    category: "Villa intera",
    tagline: "Il casale del podere, con piscina privata a sfioro sulle colline.",
    description:
      "Il cuore della tenuta: un casale in pietra restaurato con quattro camere, tre bagni e un grande soggiorno con camino che si apre sul loggiato.\n\nLa piscina privata a sfioro guarda la valle verso ovest: al tramonto le colline cambiano colore ogni dieci minuti. Ideale per famiglie e gruppi di amici che cercano spazio, riservatezza e la comodità di una cucina professionale.",
    guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    sizeSqm: 210,
    base: 52000,
    high: 69000,
    cleaning: 15000,
    minNights: 4,
    amenities: ["Piscina privata a sfioro", "Camino", "Cucina professionale", "Loggiato con pranzo esterno", "Barbecue a legna", "Lavatrice e asciugatrice", ...common],
    highlights: ["Piscina privata", "4 camere · 3 bagni", "Vista valle a ovest"],
    photos: [
      { src: "/images/casale-piscina.jpg", alt: "Piscina a sfioro del Casale Panorama al tramonto" },
      { src: "/images/casale-piscina-notte.jpg", alt: "Il casale illuminato la sera, con la piscina" },
      { src: "/images/casale-living.jpg", alt: "Soggiorno e zona pranzo del casale" },
      { src: "/images/casale-salotto.jpg", alt: "Salotto luminoso con piante e tessuti naturali" },
      { src: "/images/casale-camera.jpg", alt: "Camera matrimoniale con luce naturale" },
    ],
  },
  {
    slug: "il-cipresso",
    name: "Il Cipresso",
    category: "Suite",
    tagline: "La suite romantica per due, con terrazza privata sul vigneto.",
    description:
      "Una suite pensata per le coppie: letto king-size in lino, bagno con doccia walk-in e piante aromatiche, e una terrazza privata affacciata sui filari.\n\nLa colazione con i prodotti del podere arriva in terrazza all’ora che preferisci. Di sera, il silenzio della campagna e un cielo pieno di stelle.",
    guests: 2,
    bedrooms: 1,
    bathrooms: 1,
    sizeSqm: 38,
    base: 14500,
    high: 18500,
    cleaning: 4500,
    minNights: 2,
    amenities: ["Terrazza privata", "Letto king-size", "Colazione in terrazza", "Doccia walk-in", "Macchina espresso", ...common],
    highlights: ["Terrazza sul vigneto", "Colazione inclusa", "Perfetta per coppie"],
    photos: [
      { src: "/images/cipresso-camera.jpg", alt: "Camera della suite Il Cipresso con letto king-size" },
      { src: "/images/cipresso-terrazza.jpg", alt: "Terrazza panoramica con vista sulla valle" },
      { src: "/images/cipresso-vista.jpg", alt: "Calice di vino rosso davanti al vigneto" },
      { src: "/images/cipresso-bagno.jpg", alt: "Bagno con piante e luce naturale" },
    ],
  },
  {
    slug: "la-torre-del-sole",
    name: "La Torre del Sole",
    category: "Suite panoramica",
    tagline: "All’ultimo piano della torre: la vista più alta della tenuta.",
    description:
      "Ricavata nella torre colombaia del podere, è la residenza con il punto di vista più alto: finestre su tre lati e un terrazzo da cui si vede fino al mare nelle giornate limpide.\n\nInterni chiari, arredi su misura in rovere e un salotto da cui guardare il temporale arrivare dalle colline, con un libro e un bicchiere di vino.",
    guests: 2,
    bedrooms: 1,
    bathrooms: 1,
    sizeSqm: 45,
    base: 21000,
    high: 27500,
    cleaning: 5000,
    minNights: 2,
    amenities: ["Terrazzo panoramico", "Vista a 270°", "Vasca freestanding", "Arredi su misura", "Impianto audio", ...common],
    highlights: ["Vista a 270°", "Terrazzo in quota", "Vasca freestanding"],
    photos: [
      { src: "/images/torre-terrazza.jpg", alt: "Terrazzo della torre con vista al tramonto" },
      { src: "/images/torre-soggiorno.jpg", alt: "Soggiorno luminoso della Torre del Sole" },
      { src: "/images/torre-camera.jpg", alt: "Camera con grandi vetrate" },
      { src: "/images/torre-living.jpg", alt: "Angolo lettura con piante" },
    ],
  },
  {
    slug: "la-vigna",
    name: "La Vigna",
    category: "Appartamento",
    tagline: "Due camere e due bagni affacciati sui filari, per famiglie e amici.",
    description:
      "Un appartamento ampio e luminoso al primo piano del fienile grande, con due camere matrimoniali, due bagni e una cucina completa.\n\nDalle finestre si vedono i filari di Sangiovese: in settembre, durante la vendemmia, gli ospiti possono partecipare alla raccolta e alla prima pigiatura.",
    guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    sizeSqm: 80,
    base: 19500,
    high: 25500,
    cleaning: 6500,
    minNights: 3,
    amenities: ["Cucina completa", "Lavastoviglie", "Due bagni", "Vista sul vigneto", "Giardino comune", ...common],
    highlights: ["2 camere · 2 bagni", "Vendemmia con noi", "Cucina completa"],
    photos: [
      { src: "/images/vigna-soggiorno.jpg", alt: "Soggiorno dell’appartamento La Vigna" },
      { src: "/images/vigna-camera.jpg", alt: "Camera matrimoniale accogliente" },
      { src: "/images/vigna-cucina.jpg", alt: "Cucina completa e luminosa" },
      { src: "/images/vigna-bagno.jpg", alt: "Bagno con vasca" },
    ],
  },
  {
    slug: "l-uliveto",
    name: "L’Uliveto",
    category: "Appartamento",
    tagline: "Al piano terra, con giardino privato tra gli ulivi secolari.",
    description:
      "L’appartamento più indipendente della tenuta: ingresso dal giardino privato, due camere e una cucina abitabile che si apre sul pergolato.\n\nGli ulivi secolari attorno alla casa producono l’olio che trovi in dispensa. A novembre, con la frangitura, il profumo dell’olio nuovo arriva fino in casa.",
    guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    sizeSqm: 72,
    base: 17500,
    high: 23500,
    cleaning: 6500,
    minNights: 3,
    amenities: ["Giardino privato", "Pergolato", "Cucina abitabile", "Culla su richiesta", "Animali ammessi", ...common],
    highlights: ["Giardino privato", "Pet friendly", "Al piano terra"],
    photos: [
      { src: "/images/uliveto-soggiorno.jpg", alt: "Soggiorno dell’Uliveto con arredi in fibre naturali" },
      { src: "/images/uliveto-camera.jpg", alt: "Camera con testata imbottita" },
      { src: "/images/uliveto-cucina.jpg", alt: "Cucina abitabile con piano in marmo" },
      { src: "/images/uliveto-bagno.jpg", alt: "Bagno con doccia in vetro" },
    ],
  },
  {
    slug: "il-fienile",
    name: "Il Fienile",
    category: "Loft",
    tagline: "Il vecchio fienile diventato un loft con travi a vista.",
    description:
      "Soffitti alti, travi in castagno e una grande vetrata dove un tempo entrava il fieno: il loft è un unico spazio luminoso con camera soppalcata e divano letto.\n\nPerfetto per una coppia con un bambino o per chi lavora da remoto: scrivania vista colline e connessione in fibra.",
    guests: 3,
    bedrooms: 1,
    bathrooms: 1,
    sizeSqm: 55,
    base: 15500,
    high: 20500,
    cleaning: 5000,
    minNights: 2,
    amenities: ["Travi a vista", "Soppalco", "Divano letto", "Postazione di lavoro", "Cucina a vista", ...common],
    highlights: ["Travi in castagno", "Smart working", "Fino a 3 ospiti"],
    photos: [
      { src: "/images/fienile-soggiorno.jpg", alt: "Loft del Fienile con piante e luce naturale" },
      { src: "/images/fienile-camera.jpg", alt: "Camera del loft con tessuti colorati" },
      { src: "/images/fienile-cucina.jpg", alt: "Ospiti che cucinano insieme nella cucina a vista" },
      { src: "/images/fienile-camera-2.jpg", alt: "Letto matrimoniale con testata capitonné" },
    ],
  },
];

export const SEED_GUESTS = [
  ["Giulia Romano", "IT"],
  ["Lukas Becker", "DE"],
  ["Sophie Martin", "FR"],
  ["Emma de Vries", "NL"],
  ["James Whitfield", "GB"],
  ["Marco Bianchi", "IT"],
  ["Anna Schmidt", "DE"],
  ["Claire Dubois", "FR"],
  ["Pieter Jansen", "NL"],
  ["Laura Conti", "IT"],
  ["Oliver Hughes", "GB"],
  ["Francesca Galli", "IT"],
  ["Jonas Weber", "CH"],
  ["Isabelle Laurent", "BE"],
  ["Tom van Dijk", "NL"],
  ["Chiara Ferri", "IT"],
  ["Hannah Müller", "AT"],
  ["Luca Moretti", "IT"],
  ["Charlotte Evans", "US"],
  ["Matteo Ricci", "IT"],
] as const;
