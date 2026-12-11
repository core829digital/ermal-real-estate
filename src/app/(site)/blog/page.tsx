import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { sortedPosts } from "@/content/posts";
import { formatDateLong } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Journal",
  description: "Storie di stagione dalle colline di Costallaia: territorio, tavola, vendemmia e olio nuovo.",
};

export default function BlogPage() {
  const [first, ...rest] = sortedPosts();
  return (
    <>
      <section className="container-x pt-40 pb-16 sm:pt-48">
        <p className="eyebrow">Journal</p>
        <SplitReveal as="h1" immediate className="display mt-5 max-w-4xl text-[clamp(3rem,8vw,7.5rem)]">
          Storie di <em className="text-brand-fg">stagione.</em>
        </SplitReveal>
      </section>

      {first && (
        <section className="container-x pb-20">
          <Link href={`/blog/${first.slug}`} className="group grid items-center gap-10 lg:grid-cols-12">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2rem] lg:col-span-7">
              <Image src={first.cover.src} alt={first.cover.alt} fill priority sizes="(min-width:1024px) 58vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
            </div>
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-[0.16em] text-brand-fg uppercase">
                {first.category} · {formatDateLong(first.date)} · {first.readingMinutes} min
              </p>
              <h2 className="display mt-4 text-5xl leading-[1.02] transition-colors group-hover:text-brand-fg sm:text-6xl">{first.title}</h2>
              <p className="mt-5 text-lg leading-relaxed text-fg-muted">{first.excerpt}</p>
              <span className="mt-8 inline-block text-sm font-semibold link-underline">Leggi l’articolo</span>
            </div>
          </Link>
        </section>
      )}

      <section className="container-x border-t border-line pt-16 pb-32">
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
          {rest.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.08} as="article">
              <Link href={`/blog/${p.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <Image src={p.cover.src} alt={p.cover.alt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />
                </div>
                <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-brand-fg uppercase">
                  {p.category} · {p.readingMinutes} min
                </p>
                <h2 className="display mt-3 text-3xl leading-tight transition-colors group-hover:text-brand-fg">{p.title}</h2>
                <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-fg-muted">{p.excerpt}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
