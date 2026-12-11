import { readdir } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ApartmentForm } from "@/components/admin/ApartmentForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { getApartmentById } from "@/lib/data/apartments";

export default async function EditApartment({ params }: PageProps<"/admin/appartamenti/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const a = await getApartmentById(id);
  if (!a) notFound();
  let library: string[] = [];
  try {
    library = (await readdir(path.join(process.cwd(), "public/images"))).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).map((f) => `/images/${f}`);
  } catch {
    library = a.photos.map((p) => p.src);
  }
  return (
    <>
      <Link href="/admin/appartamenti" className="mb-4 inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Residenze
      </Link>
      <PageHeader
        title={a.name}
        description="Prezzi e disponibilità si aggiornano subito sul sito e nei preventivi."
        actions={
          <Link href={`/appartamenti/${a.slug}`} target="_blank" className="text-sm font-semibold text-brand-fg">
            Vedi sul sito ↗
          </Link>
        }
      />
      <ApartmentForm apartment={a} library={library} />
    </>
  );
}
