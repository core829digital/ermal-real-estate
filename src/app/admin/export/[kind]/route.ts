import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/auth/session";
import { listBookings } from "@/lib/data/bookings";
import { kpi, listGuests, yearReport } from "@/lib/data/operations";
import { getDb, iso } from "@/lib/db/client";
import { todayInRome } from "@/lib/dates";
import { csvResponse, euros, toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

const STATUS_IT: Record<string, string> = { confirmed: "Confermata", pending: "In attesa", cancelled: "Annullata", expired: "Scaduta", blocked: "Blocco" };
const PAY_IT: Record<string, string> = { paid: "Pagato", unpaid: "Da pagare", refunded: "Rimborsato", failed: "Fallito", offline: "Offline" };
const SOURCE_IT: Record<string, string> = { website: "Sito", manual: "Manuale", core829: "CORE829", block: "Blocco" };

/** Esportazioni del backoffice: solo per amministratori autenticati, mai in cache. */
export async function GET(req: NextRequest, ctx: RouteContext<"/admin/export/[kind]">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Non autorizzato", { status: 401 });
  const { kind } = await ctx.params;
  const today = todayInRome();

  switch (kind) {
    case "ospiti": {
      const guests = await listGuests({ sort: "recent", limit: 10_000 });
      return csvResponse(
        `costanorama-ospiti-${today}.csv`,
        toCsv(
          ["Nome", "Email", "Telefono", "Soggiorni", "Notti", "Pagato (EUR)", "Primo soggiorno", "Ultimo soggiorno", "Prossimo soggiorno", "Newsletter"],
          guests.map((g) => [g.name, g.email, g.phone, g.stays, g.nights, euros(g.spentCents), g.firstStay, g.lastStay, g.nextStay, g.newsletter ?? ""])
        )
      );
    }
    case "prenotazioni": {
      const list = await listBookings({ limit: 10_000 });
      return csvResponse(
        `costanorama-prenotazioni-${today}.csv`,
        toCsv(
          ["Riferimento", "Residenza", "Arrivo", "Partenza", "Notti", "Ospiti", "Nome", "Email", "Telefono", "Stato", "Pagamento", "Origine", "Soggiorno (EUR)", "Pulizie (EUR)", "Totale (EUR)", "Check-in", "Check-out", "Creata"],
          list.map((b) => [
            b.reference,
            b.apartmentName,
            b.checkIn,
            b.checkOut,
            b.nights,
            b.guests,
            b.guestName,
            b.guestEmail,
            b.guestPhone,
            STATUS_IT[b.status] ?? b.status,
            PAY_IT[b.paymentStatus] ?? b.paymentStatus,
            SOURCE_IT[b.source] ?? b.source,
            euros(b.accommodationCents),
            euros(b.cleaningCents),
            euros(b.totalCents),
            b.checkedInAt,
            b.checkedOutAt,
            b.createdAt,
          ])
        )
      );
    }
    case "newsletter": {
      const db = await getDb();
      const rows = await db.query<{ email: string; status: string; source: string | null; created_at: unknown; confirmed_at: unknown }>(
        `SELECT email, status, source, created_at, confirmed_at FROM newsletter_subscribers WHERE status = 'confirmed' ORDER BY confirmed_at DESC`
      );
      return csvResponse(
        `costanorama-newsletter-${today}.csv`,
        toCsv(
          ["Email", "Origine", "Iscritto il", "Confermato il"],
          rows.map((r) => [r.email, r.source, iso(r.created_at), r.confirmed_at ? iso(r.confirmed_at) : ""])
        )
      );
    }
    case "report": {
      const thisYear = +today.slice(0, 4);
      const y = Number(req.nextUrl.searchParams.get("anno"));
      const year = Number.isInteger(y) && y >= thisYear - 5 && y <= thisYear + 2 ? y : thisYear;
      const r = await yearReport(year);
      const row = (scope: string, x: (typeof r.months)[number]) => {
        const k = kpi(x);
        return [scope, x.label, x.nightsSold, x.capacityNights, Math.round(k.occupancy * 1000) / 10, euros(x.revenueCents), euros(k.adrCents), euros(k.revparCents), x.bookings];
      };
      return csvResponse(
        `costanorama-report-${year}.csv`,
        toCsv(
          ["Sezione", "Voce", "Notti vendute", "Notti disponibili", "Occupazione %", "Ricavo camere (EUR)", "ADR (EUR)", "RevPAR (EUR)", "Prenotazioni"],
          [...r.months.map((m) => row("Mese", m)), ...r.apartments.map((a) => row("Residenza", a))]
        )
      );
    }
    default:
      return new Response("Non trovato", { status: 404 });
  }
}
