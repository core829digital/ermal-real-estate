"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { saveApartment } from "@/app/admin/actions";
import { Field, Input, Textarea } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import type { Apartment, Photo } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const euros = (c: number) => String(c / 100);
const cents = (e: string) => Math.round(Number(e.replace(",", ".")) * 100);

export function ApartmentForm({ apartment: a, library }: { apartment: Apartment; library: string[] }) {
  const [pending, start] = useTransition();
  const [v, setV] = useState({
    name: a.name,
    tagline: a.tagline,
    description: a.description,
    category: a.category,
    guests: String(a.guests),
    bedrooms: String(a.bedrooms),
    bathrooms: String(a.bathrooms),
    sizeSqm: String(a.sizeSqm),
    base: euros(a.basePriceCents),
    high: euros(a.highSeasonPriceCents),
    cleaning: euros(a.cleaningFeeCents),
    minNights: String(a.minNights),
  });
  const [active, setActive] = useState(a.active);
  const [amenities, setAmenities] = useState<string[]>(a.amenities);
  const [newAmenity, setNewAmenity] = useState("");
  const [photos, setPhotos] = useState<Photo[]>(a.photos);
  const [picker, setPicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    start(async () => {
      const r = await saveApartment(a.id, {
        name: v.name,
        tagline: v.tagline,
        description: v.description,
        category: v.category,
        guests: Number(v.guests),
        bedrooms: Number(v.bedrooms),
        bathrooms: Number(v.bathrooms),
        sizeSqm: Number(v.sizeSqm),
        basePriceCents: cents(v.base),
        highSeasonPriceCents: cents(v.high),
        cleaningFeeCents: cents(v.cleaning),
        minNights: Number(v.minNights),
        active,
        amenities,
        photos,
      });
      if (r.ok) {
        setErrors({});
        setStatus({ ok: true, t: r.message ?? "Salvato" });
      } else {
        setErrors(r.fields ?? {});
        setStatus({ ok: false, t: r.error });
      }
    });
  };

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setPhotos(next);
  };

  const section = "rounded-3xl border border-line bg-bg p-6";
  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <section className={section}>
          <h2 className="mb-5 text-sm font-semibold">Testi</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome" htmlFor="a-name" error={errors.name}>
              <Input id="a-name" value={v.name} onChange={set("name")} maxLength={60} />
            </Field>
            <Field label="Categoria" htmlFor="a-cat" error={errors.category}>
              <Input id="a-cat" value={v.category} onChange={set("category")} maxLength={40} />
            </Field>
            <Field label="Sottotitolo" htmlFor="a-tag" error={errors.tagline} className="sm:col-span-2">
              <Input id="a-tag" value={v.tagline} onChange={set("tagline")} maxLength={140} />
            </Field>
            <Field label="Descrizione" htmlFor="a-desc" error={errors.description} hint="Riga vuota = nuovo paragrafo. Il testo viene sanificato: niente HTML." className="sm:col-span-2">
              <Textarea id="a-desc" rows={8} value={v.description} onChange={set("description")} maxLength={4000} />
            </Field>
          </div>
        </section>

        <section className={section}>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Foto ({photos.length})</h2>
            <button type="button" onClick={() => setPicker((p) => !p)} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:bg-fg/5">
              <ImagePlus className="size-4" /> Aggiungi dalla libreria
            </button>
          </div>
          {errors.photos && <p className="mb-3 text-sm text-danger">{errors.photos}</p>}
          {picker && (
            <div className="mb-5 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto rounded-2xl border border-line p-2 sm:grid-cols-6" data-lenis-prevent>
              {library.map((src) => {
                const used = photos.some((p) => p.src === src);
                return (
                  <button
                    key={src}
                    type="button"
                    disabled={used}
                    onClick={() => setPhotos([...photos, { src, alt: `${v.name} · ${src.split("/").pop()!.replace(/\.\w+$/, "").replace(/-/g, " ")}` }])}
                    className={cn("relative aspect-square overflow-hidden rounded-lg", used && "opacity-30")}
                    aria-label={`Aggiungi ${src}`}
                  >
                    <Image src={src} alt="" fill sizes="120px" className="object-cover" />
                  </button>
                );
              })}
            </div>
          )}
          <ul className="space-y-3">
            {photos.map((p, i) => (
              <li key={p.src} className="flex items-center gap-3 rounded-2xl border border-line p-2">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                  <Image src={p.src} alt="" fill sizes="96px" className="object-cover" />
                  {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[0.6rem] font-semibold text-white">Copertina</span>}
                </div>
                <input
                  aria-label={`Testo alternativo foto ${i + 1}`}
                  value={p.alt}
                  onChange={(e) => setPhotos(photos.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                  className="min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 py-2 text-sm outline-none focus:border-line"
                  maxLength={160}
                />
                <div className="flex shrink-0">
                  <button type="button" onClick={() => move(i, -1)} aria-label="Sposta su" className="grid size-8 place-items-center rounded-full hover:bg-fg/5"><ArrowUp className="size-4" /></button>
                  <button type="button" onClick={() => move(i, 1)} aria-label="Sposta giù" className="grid size-8 place-items-center rounded-full hover:bg-fg/5"><ArrowDown className="size-4" /></button>
                  <button type="button" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label="Rimuovi foto" className="grid size-8 place-items-center rounded-full text-danger hover:bg-danger/10"><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={section}>
          <h2 className="mb-5 text-sm font-semibold">Servizi</h2>
          <div className="flex flex-wrap gap-2">
            {amenities.map((x) => (
              <span key={x} className="inline-flex items-center gap-1.5 rounded-full bg-brand-mist py-1.5 pr-2 pl-3 text-sm">
                {x}
                <button type="button" aria-label={`Rimuovi ${x}`} onClick={() => setAmenities(amenities.filter((y) => y !== x))} className="grid size-5 place-items-center rounded-full hover:bg-fg/10">
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Input
              value={newAmenity}
              onChange={(e) => setNewAmenity(e.target.value)}
              placeholder="Nuovo servizio (es. Barbecue)"
              maxLength={60}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (newAmenity.trim() && !amenities.includes(newAmenity.trim())) setAmenities([...amenities, newAmenity.trim()]);
                  setNewAmenity("");
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (newAmenity.trim() && !amenities.includes(newAmenity.trim())) setAmenities([...amenities, newAmenity.trim()]);
                setNewAmenity("");
              }}
              className="grid size-[3.2rem] shrink-0 place-items-center rounded-2xl border border-line hover:bg-fg/5"
              aria-label="Aggiungi servizio"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className={cn(section, "xl:sticky xl:top-28")}>
          <h2 className="mb-5 text-sm font-semibold">Prezzi e regole</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Bassa stagione €/notte" htmlFor="a-base" error={errors.basePriceCents}>
              <Input id="a-base" inputMode="decimal" value={v.base} onChange={set("base")} />
            </Field>
            <Field label="Alta stagione €/notte" htmlFor="a-high" error={errors.highSeasonPriceCents}>
              <Input id="a-high" inputMode="decimal" value={v.high} onChange={set("high")} />
            </Field>
            <Field label="Pulizie €" htmlFor="a-clean" error={errors.cleaningFeeCents}>
              <Input id="a-clean" inputMode="decimal" value={v.cleaning} onChange={set("cleaning")} />
            </Field>
            <Field label="Notti minime" htmlFor="a-min" error={errors.minNights}>
              <Input id="a-min" type="number" min={1} max={30} value={v.minNights} onChange={set("minNights")} />
            </Field>
            <Field label="Ospiti max" htmlFor="a-guests" error={errors.guests}>
              <Input id="a-guests" type="number" min={1} max={20} value={v.guests} onChange={set("guests")} />
            </Field>
            <Field label="m²" htmlFor="a-size" error={errors.sizeSqm}>
              <Input id="a-size" type="number" value={v.sizeSqm} onChange={set("sizeSqm")} />
            </Field>
            <Field label="Camere" htmlFor="a-bed" error={errors.bedrooms}>
              <Input id="a-bed" type="number" value={v.bedrooms} onChange={set("bedrooms")} />
            </Field>
            <Field label="Bagni" htmlFor="a-bath" error={errors.bathrooms}>
              <Input id="a-bath" type="number" value={v.bathrooms} onChange={set("bathrooms")} />
            </Field>
          </div>
          <p className="mt-3 text-xs text-fg-subtle">Alta stagione: 1 giugno – 30 settembre e 20 dicembre – 6 gennaio.</p>
          <label className="mt-5 flex cursor-pointer items-center justify-between rounded-2xl border border-line px-4 py-3">
            <span className="text-sm font-medium">Pubblicata sul sito</span>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="peer sr-only" />
            <span className="relative h-6 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-success after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
          </label>
          {status && <p className={cn("mt-4 text-sm font-medium", status.ok ? "text-success" : "text-danger")} role="status">{status.t}</p>}
          <Button type="submit" variant="primary" size="md" className="mt-5 w-full" loading={pending}>
            Salva e pubblica
          </Button>
        </section>
      </div>
    </form>
  );
}
