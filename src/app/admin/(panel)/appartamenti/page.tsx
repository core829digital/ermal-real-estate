import Image from "next/image";
import Link from "next/link";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { listApartments } from "@/lib/data/apartments";
import { formatEuro } from "@/lib/pricing";

export default async function ApartmentsAdmin() {
  await requireAdmin();
  const apartments = await listApartments({ includeInactive: true });
  return (
    <>
      <PageHeader title="Residenze" description="Prezzi, foto, testi e servizi. Le modifiche sono pubblicate immediatamente sul sito." />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {apartments.map((a) => (
          <Link key={a.id} href={`/admin/appartamenti/${a.id}`} className="group">
            <Card className="h-full p-0 transition-shadow hover:shadow-lift sm:p-0">
              <div className="relative aspect-[16/10] overflow-hidden rounded-t-3xl">
                <Image src={a.photos[0]?.src ?? "/images/casale-piscina.jpg"} alt="" fill sizes="33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                {!a.active && <span className="absolute top-3 left-3 rounded-full bg-inchiostro/85 px-3 py-1 text-xs font-semibold text-white">Non pubblicata</span>}
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-fg-subtle uppercase">{a.category}</p>
                <p className="display mt-1 text-3xl">{a.name}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <p className="text-xs text-fg-subtle">Bassa</p>
                    <p className="font-semibold tabular-nums">{formatEuro(a.basePriceCents)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-fg-subtle">Alta</p>
                    <p className="font-semibold tabular-nums">{formatEuro(a.highSeasonPriceCents)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-fg-subtle">Min. notti</p>
                    <p className="font-semibold tabular-nums">{a.minNights}</p>
                  </div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
