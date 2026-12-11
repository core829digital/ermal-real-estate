import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy e cookie", description: `Informativa privacy e cookie di ${site.name}.` };

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  {
    id: "titolare",
    title: "Titolare del trattamento",
    body: [`Il titolare del trattamento è la società che gestisce ${site.name} (ragione sociale, sede e P. IVA da completare). Contatto privacy: ${site.contacts.email}.`],
  },
  {
    id: "dati",
    title: "Dati trattati e finalità",
    body: [
      "Prenotazioni: nome, email, telefono, date di soggiorno e richieste particolari, per gestire la prenotazione e gli obblighi di legge (es. comunicazione alloggiati e tassa di soggiorno). Base giuridica: esecuzione del contratto e obbligo legale.",
      "Pagamenti: elaborati da Stripe Payments Europe Ltd. I dati della carta non transitano né vengono conservati sui nostri sistemi.",
      "Richieste di contatto: i dati inseriti nel modulo, per rispondere. Base giuridica: misure precontrattuali su richiesta dell’interessato.",
      "Newsletter: solo l’email, con doppio consenso (double opt-in). Puoi revocare il consenso in qualsiasi momento.",
    ],
  },
  {
    id: "sicurezza",
    title: "Sicurezza",
    body: [
      "Il sito utilizza connessione cifrata (HTTPS/HSTS), protezione anti-bot Cloudflare Turnstile sui moduli, validazione e sanitizzazione di ogni dato inserito, firme crittografiche sugli eventi di pagamento e una Content Security Policy restrittiva.",
    ],
  },
  {
    id: "conservazione",
    title: "Conservazione",
    body: ["I dati delle prenotazioni sono conservati per il tempo richiesto dagli obblighi fiscali e amministrativi; i messaggi di contatto per 24 mesi; l’iscrizione alla newsletter fino alla revoca."],
  },
  {
    id: "cookie",
    title: "Cookie",
    body: [
      "Cookie tecnici: necessari al funzionamento (preferenza del tema, scelta sui cookie, sessione dell’area riservata). Non richiedono consenso.",
      "Cookie analitici (Google Analytics 4): installati solo dopo il tuo consenso esplicito tramite il banner, con IP anonimizzato e Consent Mode v2. Puoi modificare la scelta in qualsiasi momento con il link “Preferenze cookie” nel piè di pagina.",
      "Cloudflare Turnstile: servizio anti-bot che può trattare dati tecnici del browser per distinguere persone e bot, senza finalità di profilazione.",
    ],
  },
  {
    id: "diritti",
    title: "I tuoi diritti",
    body: [`Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opporti al trattamento scrivendo a ${site.contacts.email}. Hai diritto di proporre reclamo al Garante per la protezione dei dati personali.`],
  },
];

export default function PrivacyPage() {
  return (
    <section className="container-x pt-40 pb-28 sm:pt-48">
      <p className="eyebrow">Informativa</p>
      <h1 className="display mt-5 text-6xl sm:text-8xl">Privacy e cookie</h1>
      <p className="mt-6 max-w-2xl rounded-2xl border border-warning/30 bg-warning/10 px-5 py-4 text-sm leading-relaxed">
        Testo di esempio per la bozza: va completato con i dati societari e verificato da un consulente legale prima della pubblicazione.
      </p>
      <div className="mt-14 grid gap-12 lg:grid-cols-12">
        <nav aria-label="Indice" className="lg:col-span-3">
          <ul className="space-y-2 text-sm lg:sticky lg:top-28">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-fg-muted hover:text-fg">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl space-y-14 lg:col-span-9">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2 className="display text-4xl">{s.title}</h2>
              <div className="mt-4 space-y-4 leading-[1.8] text-fg-muted">
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
