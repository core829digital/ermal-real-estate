# COSTANORAMA · Agriturismo & Residenze

Sito vetrina + sistema di prenotazione con pagamento online per le residenze dell'agriturismo di Costallaia.
Bozza avanzata realizzata da **CORE829 SRL**: funziona interamente in **modalità demo** (nessun servizio esterno collegato) ed è pronta per il passaggio in produzione impostando le variabili d'ambiente.

> Il nome **COSTANORAMA** nasce dalla fusione di **Costa**llaia + Pa**norama**: una sola parola, un solo orizzonte.

---

## Cosa contiene

| Area | Funzionalità |
|---|---|
| **Sito pubblico** | Home immersiva (scena 3D Three.js giorno/notte, GSAP + ScrollTrigger, Lenis, Framer Motion), residenze con galleria, calendario disponibilità e prezzi, blog (Journal), contatti, newsletter double opt-in, privacy, tema chiaro/scuro senza flash |
| **Prenotazioni** | Preventivo calcolato solo dal server e firmato (JWS), blocco temporaneo delle date, pagamento Stripe Checkout (in demo: checkout simulato), conferma via webhook firmato, pagina personale di gestione con annullamento e rimborso |
| **Backoffice** `/admin` · operatività | **Oggi**: arrivi e partenze del giorno con check-in/check-out in un tocco, lista "Da fare" (arrivi con casa non pronta, check-in/out mancanti, pulizie, prenotazioni da visionare, messaggi), striscia dei prossimi 7 giorni; **Arrivi e partenze** su 14 giorni, stampabile come foglio di reception; **Calendario**; **Pulizie** (da pulire → in corso → pulita → pronta, aggiornabile dal telefono; il check-out segna automaticamente la casa da pulire) |
| **Backoffice** · vendite | **Prenotazioni** con scheda completa (cronologia di ogni evento con autore, note interne mai visibili all'ospite, importi e tassa di soggiorno, azioni); **Ospiti** raggruppati per email con storico, spesa, ritorni e newsletter; **Tariffe e offerte** per periodo (percentuale o prezzo fisso, per tutte o una residenza, anteprima del prezzo, applicate subito ai preventivi e mostrate all'ospite); **Report** annuale (occupazione, ADR, RevPAR, per mese, residenza e canale) |
| **Backoffice** · gestione | Residenze (prezzi, foto, testi, servizi), messaggi, iscritti newsletter, Notification Center in tempo reale, archivio email con anteprima, pannello sicurezza con laboratorio attacchi, prenotazioni manuali e blocchi date; esportazioni CSV per Excel (prenotazioni, ospiti, newsletter, report) protette da login e da CSV injection |
| **Integrazione** | Eventi firmati HMAC verso/da `bookings.core829.net` (`X-Core829-Signature`) |
| **Brand** | Kit completo in `brand/kit` (loghi, simbolo, icone per tutti i dispositivi, social) generato da `brand/tokens.json` |

## Sicurezza implementata

- **Webhook Stripe**: verifica firma `Stripe-Signature` (HMAC-SHA256, confronto a tempo costante), finestra anti-replay di 5 minuti, **IP allowlist** degli IP ufficiali Stripe (aggiornata ogni 24 h da `stripe.com/files/ips/ips_webhooks.json`), **riconferma dell'evento via API Stripe** in produzione, idempotenza sugli ID evento, controllo incrociato sessione ↔ prenotazione, importo e valuta.
- **Eventi firmati lato server** con header dedicati: `X-Quote-Signature` (preventivo), `X-Core829-Signature` (integrazione), schema `t=…,v1=…` come Stripe.
- **Anti-overbooking a livello di database**: vincolo di esclusione Postgres (`btree_gist`) sulle date, impossibile da aggirare anche con richieste simultanee.
- **Input**: validazione rigorosa con Zod (schemi `strict`), sanificazione del testo (tag, caratteri di controllo, bidi override, schemi `javascript:`), limiti di lunghezza, honeypot.
- **Anti-bot**: Cloudflare Turnstile su prenotazione, contatti, newsletter e login (verifica lato server).
- **XSS / clickjacking**: Content-Security-Policy con nonce per richiesta + `strict-dynamic`, HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Referrer/Permissions-Policy. Nessun HTML utente viene mai renderizzato; le email in anteprima sono in iframe sandbox.
- **CSRF**: controllo stessa origine su tutte le POST dal browser; cookie di sessione admin `HttpOnly`, `Secure` (in produzione), `SameSite=Strict`.
- **Backoffice**: password con scrypt, sessioni opache lato server, rate limit per IP e per account, risposte uniformi contro l'enumerazione degli account, registro eventi di sicurezza.

Nel backoffice, **Sicurezza → Laboratorio attacchi** permette di dimostrare dal vivo che firma falsa, IP non Stripe, replay, duplicati, importi manomessi e firme CORE829 contraffatte vengono respinti.

---

## Avvio in locale

Requisiti: Node.js ≥ 20.

```bash
npm install
```

```bash
npm run dev
```

Apri http://localhost:3000. Backoffice: http://localhost:3000/admin/login — in demo le credenziali sono mostrate nella pagina di login.

Altri comandi:

```bash
npm run build
```

```bash
npm run lint
```

```bash
npm run brand
```

```bash
npm run brand:guide
```

(`npm run brand` rigenera l'intero kit di marca da `brand/tokens.json`; `npm run brand:guide` rigenera il PDF `brand/Costanorama-Linee-guida-marchio.pdf`.)

## Deploy su Vercel

1. **Importa il repository** su Vercel (framework rilevato automaticamente: Next.js). Senza variabili il sito va online in modalità demo.
2. **Database** — Vercel → Storage → *Neon* → collega al progetto: `DATABASE_URL` viene creata in automatico. Al primo avvio lo schema viene creato da solo.
3. **Segreto applicativo** — imposta `APP_SECRET` (comando di generazione in `.env.example`).
4. **Backoffice** — imposta `ADMIN_EMAIL` e `ADMIN_PASSWORD` **prima** del primo avvio con Neon (l'account viene creato quando il database è vuoto).
5. **Stripe**
   - `STRIPE_SECRET_KEY` (prima `sk_test_…`, poi `sk_live_…`).
   - Dashboard Stripe → Developers → Webhooks → *Add endpoint*: `https://<dominio>/api/webhooks/stripe`, eventi:
     `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.payment_failed`, `charge.refunded`.
   - Copia il *Signing secret* in `STRIPE_WEBHOOK_SECRET`.
6. **Turnstile** — Cloudflare → Turnstile → aggiungi il dominio → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`.
7. **Email** — crea un account Resend, verifica il dominio (record DNS SPF/DKIM) → `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_NOTIFY_EMAIL`.
8. **Analytics** — `NEXT_PUBLIC_GA_MEASUREMENT_ID` (GA4). Si carica solo dopo il consenso cookie (Consent Mode v2).
9. **Dominio** — Vercel → Domains, poi `NEXT_PUBLIC_SITE_URL` con l'URL definitivo.

L'elenco completo e commentato è in [`.env.example`](.env.example).

## Checklist prima del lancio

- [ ] Tutte le variabili sopra impostate; nel backoffice **Sicurezza → Configurazione** deve risultare tutto verde.
- [ ] Database Neon: al primo avvio vengono inseriti anche **dati dimostrativi** (prenotazioni, messaggi). Prima del lancio vanno svuotati, lasciando solo residenze e account admin.
- [ ] Sostituire le **foto segnaposto** (Unsplash, crediti in `public/images/CREDITS.txt`): alcune non sono della Toscana. Servono foto reali della struttura.
- [ ] Sostituire **testi, contatti, indirizzo, prezzi e regole** di esempio (telefono `+39 000 000 0000`, email, orari, tassa di soggiorno).
- [ ] **Privacy e cookie policy**: il testo è un modello, va revisionato da un consulente legale (GDPR).
- [ ] Dati fiscali obbligatori nel footer (ragione sociale, P.IVA, CIN/CIR della struttura).
- [ ] Verifica marchio e disponibilità dominio per "Costanorama".
- [ ] Rate limit: in questa versione è in memoria per istanza; con traffico elevato conviene un archivio condiviso (es. Upstash Redis).

## Struttura

```
src/
  app/(site)/        pagine pubbliche
  app/admin/         backoffice (login + pannello)
  app/api/           API: availability, quote, bookings, webhooks/stripe, integrations/core829, contact, newsletter, admin
  components/        UI, motion, 3D, booking, admin
  lib/               db (schema, seed, client), data, payments, security, email, integrations
  proxy.ts           CSP con nonce + header di sicurezza
brand/               token, font e kit di marca generato
scripts/brand/       generatore del kit di marca
```

## Colori

| Nome | HEX | Uso |
|---|---|---|
| RAL 5024 Pastellblau | `#6093AC` | primario |
| RAL 5024 Profondo | `#3B6A82` | testi e link su chiaro (AA) |
| Azzurro Pastellato · Ciano | `#BBE8ED` | secondario, cielo, accenti su scuro |
| Bruma | `#E6F7F9` | fondi delicati |
| Collina | `#89BBC8` | tinta intermedia |
| Inchiostro / Notte | `#10222C` / `#0B161B` | testi, fondi scuri e Dark Mode |
| Travertino / Pietra | `#F4ECDF` / `#E4D8C6` | fondo chiaro (muro di calce), bordi e cornici |
| Cotto | `#A4482A` | accento caldo: corsivi dei titoli, dettagli (AA su Travertino) |
| Miele | `#E8B46A` | luce dorata: accenti su fondi scuri, bagliori |

Tipografia: **Fraunces** (titoli, asse SOFT al massimo) + **Manrope** (testi e interfaccia), entrambi con licenza SIL OFL. Il marchio usa due tagli dedicati di Fraunces generati dal carattere variabile: *Wordmark* (tondo 300, SOFT 0) e *Monogram* (corsivo 420, SOFT 0).

Marchio: monogramma calligrafico **C + N** (la C di COSTA e la N di NORAMA, la giuntura del nome). Le aste della N disegnano due colline e nella loro valle tramonta un sole Miele. Geometria unica in `scripts/brand/geometry.mjs`; il sito la riceve da `src/components/brand/marks.generated.ts`, scritto da `npm run brand`.

### Direzione creativa: "L'orizzonte"

Hero "L'orizzonte": il paesaggio arriva come una fascia panoramica che si traccia dal centro, inquadrata da un mirino e misurata da un righello dei punti cardinali; scorrendo l'orizzonte si apre a tutto schermo (foto viva in WebGL con viraggio dall'ora dorata all'ora blu) e lascia spazio alla ricerca. Ogni pagina si apre dalla linea dell'orizzonte. Lo stesso linguaggio torna in tutto il sito, senza archi né finestre: cornici rettangolari con i segni d'angolo del mirino (`FrameCorners`), foto che si aprono da una fascia orizzontale (`HorizonReveal`), il sole che scorre su un righello d'orizzonte. La sezione "Una giornata a Costanorama" racconta le esperienze ora per ora, con la luce che cambia; la chiusura "Il panorama è pronto" riapre la fascia dell'hero sull'intera scena.

I valori RAL in HEX sono approssimazioni per schermo (il RAL è uno standard di vernici): per stampa e insegne usare il riferimento RAL originale.

---

© CORE829 SRL — progetto realizzato per il cliente.
