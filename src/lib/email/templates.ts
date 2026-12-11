import "server-only";
import { env } from "@/lib/env";
import { formatDateLong } from "@/lib/dates";
import { formatEuro } from "@/lib/pricing";
import { escapeHtml as e } from "@/lib/security/sanitize";
import { site } from "@/lib/site";
import type { Booking } from "@/lib/data/types";

/**
 * Template email con stili inline (compatibili Gmail, Outlook, Apple Mail).
 * OGNI valore dinamico passa da escapeHtml: nessuna iniezione HTML possibile.
 */
const C = { ink: "#10222C", calce: "#F5F2EC", pietra: "#E7E1D6", brand: "#6093AC", deep: "#3B6A82", azzurro: "#BBE8ED", muted: "#4A5A63" };

function layout(title: string, preheader: string, body: string): string {
  const logo = `${env.siteUrl}/brand/email-logo.png`;
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${e(title)}</title></head>
<body style="margin:0;padding:0;background:${C.calce};font-family:Helvetica,Arial,sans-serif;color:${C.ink}">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${e(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.calce};padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid ${C.pietra}">
<tr><td style="padding:28px 32px 20px;border-bottom:1px solid ${C.pietra}">
<img src="${logo}" width="240" height="44" alt="${e(site.name)}" style="display:block;border:0;height:auto">
</td></tr>
<tr><td style="padding:32px">${body}</td></tr>
<tr><td style="padding:22px 32px;background:${C.ink};color:${C.azzurro};font-size:12px;line-height:1.6">
<strong style="color:#fff;letter-spacing:.18em;text-transform:uppercase;font-size:11px">${e(site.name)}</strong> · ${e(site.descriptor)}<br>
${e(site.contacts.address)} · ${e(site.contacts.email)} · ${e(site.contacts.phone)}
</td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.15;color:${C.ink}">${t}</h1>`;
const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${C.muted}">${t}</p>`;
const button = (href: string, label: string) =>
  `<a href="${e(href)}" style="display:inline-block;background:${C.ink};color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:600;font-size:14px">${e(label)}</a>`;

function summary(b: Booking): string {
  const row = (k: string, v: string) =>
    `<tr><td style="padding:10px 0;color:${C.muted};font-size:14px;border-bottom:1px solid ${C.pietra}">${k}</td><td align="right" style="padding:10px 0;font-size:14px;font-weight:600;border-bottom:1px solid ${C.pietra}">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px">
${row("Riferimento", e(b.reference))}
${row("Residenza", e(b.apartmentName))}
${row("Arrivo", e(formatDateLong(b.checkIn)) + " · " + e(site.contacts.checkIn))}
${row("Partenza", e(formatDateLong(b.checkOut)) + " · " + e(site.contacts.checkOut))}
${row("Notti · Ospiti", `${b.nights} · ${b.guests}`)}
${row("Totale pagato", e(formatEuro(b.totalCents)))}
</table>`;
}

export function bookingConfirmedGuest(b: Booking, manageUrl: string) {
  return {
    subject: `Prenotazione confermata · ${b.reference} · ${site.name}`,
    html: layout(
      "Prenotazione confermata",
      `Ti aspettiamo il ${formatDateLong(b.checkIn)} a ${b.apartmentName}.`,
      `${h1(`Ti aspettiamo, ${e(b.guestName.split(" ")[0] ?? b.guestName)}.`)}
${p(`Il pagamento è andato a buon fine e la tua prenotazione presso <strong>${e(b.apartmentName)}</strong> è confermata.`)}
${summary(b)}
${p("La tassa di soggiorno comunale si salda in struttura. Per qualsiasi esigenza rispondi pure a questa email.")}
<p style="margin:24px 0 8px">${button(manageUrl, "Gestisci la prenotazione")}</p>
<p style="margin:8px 0 0;font-size:12px;color:${C.muted}">Il link è personale: non inoltrarlo.</p>`
    ),
  };
}

export function bookingOwnerAlert(b: Booking, adminUrl: string) {
  return {
    subject: `Nuova prenotazione · ${b.apartmentName} · ${formatDateLong(b.checkIn)}`,
    html: layout(
      "Nuova prenotazione",
      `${b.guestName} · ${b.nights} notti · ${formatEuro(b.totalCents)}`,
      `${h1("Nuova prenotazione pagata")}
${p(`<strong>${e(b.guestName)}</strong> (${e(b.guestEmail)}${b.guestPhone ? " · " + e(b.guestPhone) : ""}) ha prenotato e pagato online.`)}
${summary(b)}
${b.notes ? p(`<em>Note dell’ospite:</em> ${e(b.notes)}`) : ""}
<p style="margin:24px 0 0">${button(adminUrl, "Apri nel backoffice")}</p>`
    ),
  };
}

export function bookingCancelledGuest(b: Booking) {
  return {
    subject: `Prenotazione annullata · ${b.reference}`,
    html: layout(
      "Prenotazione annullata",
      `La prenotazione ${b.reference} è stata annullata.`,
      `${h1("Prenotazione annullata")}
${p(`La prenotazione <strong>${e(b.reference)}</strong> presso ${e(b.apartmentName)} è stata annullata.`)}
${b.paymentStatus === "refunded" ? p("Il rimborso è stato disposto sullo stesso metodo di pagamento: riceverai l’accredito in 5–10 giorni lavorativi.") : ""}
${p("Speriamo di accoglierti presto in un’altra occasione.")}`
    ),
  };
}

export function contactAutoReply(name: string) {
  return {
    subject: `Abbiamo ricevuto il tuo messaggio · ${site.name}`,
    html: layout(
      "Messaggio ricevuto",
      "Ti risponderemo entro 24 ore.",
      `${h1(`Grazie, ${e(name.split(" ")[0] ?? name)}.`)}
${p("Abbiamo ricevuto il tuo messaggio: ti risponderemo personalmente entro 24 ore.")}
${p("Nel frattempo puoi verificare le disponibilità e prenotare direttamente online.")}
<p style="margin:24px 0 0">${button(`${env.siteUrl}/appartamenti`, "Scopri le residenze")}</p>`
    ),
  };
}

export function contactOwnerAlert(m: { name: string; email: string; phone?: string; subject: string; message: string }) {
  return {
    subject: `Nuovo messaggio dal sito · ${m.subject}`,
    html: layout(
      "Nuovo messaggio",
      m.subject,
      `${h1("Nuovo messaggio dal sito")}
${p(`<strong>${e(m.name)}</strong> · ${e(m.email)}${m.phone ? " · " + e(m.phone) : ""}`)}
${p(`<strong>${e(m.subject)}</strong>`)}
<div style="white-space:pre-wrap;font-size:15px;line-height:1.65;color:${C.ink};background:${C.calce};border-radius:12px;padding:16px">${e(m.message)}</div>`
    ),
  };
}

export function newsletterConfirm(confirmUrl: string) {
  return {
    subject: `Conferma l’iscrizione · ${site.name}`,
    html: layout(
      "Conferma iscrizione",
      "Un clic per ricevere le nostre storie di stagione.",
      `${h1("Un ultimo passo.")}
${p("Conferma la tua iscrizione per ricevere le storie di stagione, le aperture del calendario e le offerte riservate agli iscritti. Al massimo una email al mese.")}
<p style="margin:24px 0 8px">${button(confirmUrl, "Confermo l’iscrizione")}</p>
<p style="margin:8px 0 0;font-size:12px;color:${C.muted}">Se non hai richiesto l’iscrizione ignora questa email.</p>`
    ),
  };
}
