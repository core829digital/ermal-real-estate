/**
 * Fondale statico (SVG) identico alla scena 3D: visibile al primo paint,
 * senza WebGL o con "riduci animazioni". Nessun salto visivo all'avvio.
 */
export function HeroFallback() {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="hf-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:#AEDEE5] dark:[stop-color:#050D12]" />
          <stop offset="0.7" className="[stop-color:#F5F2EC] dark:[stop-color:#19373E]" />
        </linearGradient>
        <radialGradient id="hf-halo">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#hf-sky)" />
      <circle cx="1060" cy="250" r="160" fill="url(#hf-halo)" className="opacity-70 dark:opacity-25" />
      <circle cx="1060" cy="250" r="44" className="fill-white dark:fill-[#E6F7F9]" />
      <path d="M0 560C260 470 520 500 800 540S1300 470 1600 520V1000H0Z" className="fill-[#D0EDF0] dark:fill-[#2A4A5B]" />
      <path d="M0 620C300 560 560 600 840 610S1320 560 1600 600V1000H0Z" className="fill-[#AED9E0] dark:fill-[#22404F]" />
      <path d="M0 690C260 640 600 700 900 680S1380 640 1600 680V1000H0Z" className="fill-[#89BBC8] dark:fill-[#1B3544]" />
      <path d="M0 770C320 720 640 780 940 760S1400 720 1600 750V1000H0Z" className="fill-[#6093AC] dark:fill-[#152C39]" />
      <path d="M0 850C300 810 660 860 960 840S1420 810 1600 830V1000H0Z" className="fill-[#3B6A82] dark:fill-[#10232E]" />
      <path d="M0 930C360 900 700 940 1000 925S1440 900 1600 915V1000H0Z" className="fill-[#2F5A70] dark:fill-[#0B1A22]" />
    </svg>
  );
}
