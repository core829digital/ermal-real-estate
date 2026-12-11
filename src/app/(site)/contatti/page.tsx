import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";
import { ParallaxImage } from "@/components/home/Parallax";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { listApartments } from "@/lib/data/apartments";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contatti",
  description: "Scrivici per informazioni su residenze, soggiorni di gruppo ed esperienze. Rispondiamo entro 24 ore.",
};

export default async function ContactPage() {
  const apartments = await listApartments();
  const items = [
    { icon: Mail, label: "Email", value: site.contacts.email, href: `mailto:${site.contacts.email}` },
    { icon: Phone, label: "Telefono", value: site.contacts.phone, href: `tel:${site.contacts.phone.replace(/\s/g, "")}` },
    { icon: MapPin, label: "Dove siamo", value: site.contacts.address },
    { icon: Clock, label: "Reception", value: "Tutti i giorni, 8:30 – 20:00" },
  ];
  return (
    <>
      <section className="container-x pt-40 pb-16 sm:pt-48">
        <p className="eyebrow">Contatti</p>
        <SplitReveal as="h1" immediate className="display mt-5 max-w-5xl text-[clamp(3rem,8vw,7.5rem)]">
          Parliamo del tuo <em className="text-brand-fg">prossimo orizzonte.</em>
        </SplitReveal>
      </section>
      <section className="container-x grid gap-14 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="max-w-md text-lg leading-relaxed text-fg-muted">Per soggiorni lunghi, gruppi, ricorrenze o semplici curiosità: rispondiamo personalmente, di solito in giornata.</p>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {items.map((x) => (
              <li key={x.label} className="flex items-start gap-4 py-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-mist text-brand-fg">
                  <x.icon className="size-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-fg-subtle uppercase">{x.label}</p>
                  {x.href ? (
                    <a href={x.href} className="mt-1 inline-block font-medium link-underline">
                      {x.value}
                    </a>
                  ) : (
                    <p className="mt-1 font-medium">{x.value}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <ParallaxImage src="/images/territorio-campi.jpg" alt="Colline e campi coltivati in Toscana" className="mt-10 hidden aspect-[4/3] rounded-[2rem] lg:block" sizes="40vw" />
        </div>
        <div className="lg:col-span-7">
          <ContactForm apartments={apartments.map((a) => ({ slug: a.slug, name: a.name }))} />
        </div>
      </section>
    </>
  );
}
