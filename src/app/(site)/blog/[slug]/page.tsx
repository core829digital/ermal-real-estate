import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { ParallaxImage } from "@/components/home/Parallax";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { getPost, sortedPosts, type Block } from "@/content/posts";
import { formatDateLong } from "@/lib/dates";
import { env } from "@/lib/env";
import { safeJsonLd } from "@/lib/security/sanitize";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return { title: "Articolo non trovato" };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { type: "article", publishedTime: post.date, images: [{ url: post.cover.src, alt: post.cover.alt }] },
  };
}

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "p":
      return <p>{b.text}</p>;
    case "h2":
      return <h2 className="display !mt-14 text-4xl text-fg">{b.text}</h2>;
    case "quote":
      return (
        <blockquote className="!my-12 border-l-2 border-brand pl-6">
          <p className="display text-3xl leading-snug text-fg">“{b.text}”</p>
          {b.cite && <cite className="mt-3 block text-sm not-italic text-fg-subtle">— {b.cite}</cite>}
        </blockquote>
      );
    case "list":
      return (
        <ul className="space-y-2 pl-5 [list-style:'—__']">
          {b.items.map((i) => (
            <li key={i} className="pl-1">
              {i}
            </li>
          ))}
        </ul>
      );
    case "image":
      return (
        <figure className="!my-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem]">
            <Image src={b.src} alt={b.alt} fill sizes="(min-width:768px) 720px, 100vw" className="object-cover" />
          </div>
          {b.caption && <figcaption className="mt-3 text-sm text-fg-subtle">{b.caption}</figcaption>}
        </figure>
      );
  }
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const more = sortedPosts().filter((p) => p.slug !== post.slug).slice(0, 2);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    image: `${env.siteUrl}${post.cover.src}`,
    publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: `${env.siteUrl}/brand/logo-orizzontale-colori.svg` } },
    mainEntityOfPage: `${env.siteUrl}/blog/${post.slug}`,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <header className="container-x pt-36 sm:pt-44">
        <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-fg-muted hover:text-fg">
          <ArrowLeft className="size-4" /> Journal
        </Link>
        <p className="mt-10 text-xs font-semibold tracking-[0.16em] text-brand-fg uppercase">
          {post.category} · {formatDateLong(post.date)} · {post.readingMinutes} min di lettura
        </p>
        <SplitReveal as="h1" immediate className="display mt-5 max-w-5xl text-[clamp(2.8rem,7vw,6.5rem)]">
          {post.title}
        </SplitReveal>
        <p className="mt-6 max-w-2xl text-xl leading-relaxed text-fg-muted">{post.excerpt}</p>
      </header>
      <div className="container-x mt-14">
        <ParallaxImage src={post.cover.src} alt={post.cover.alt} priority className="aspect-[16/8] rounded-[2rem]" sizes="100vw" speed={8} />
      </div>
      <div className="container-x">
        <div className="mx-auto max-w-[44rem] space-y-6 py-20 text-[1.12rem] leading-[1.85] text-fg-muted">
          {post.body.map((b, i) => (
            <BlockView key={i} b={b} />
          ))}
        </div>
      </div>
      <section className="border-t border-line bg-bg-elev py-20" aria-label="Altri articoli e newsletter">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow">Continua a leggere</p>
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              {more.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="group">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
                    <Image src={p.cover.src} alt={p.cover.alt} fill sizes="(min-width:640px) 30vw, 100vw" className="object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
                  </div>
                  <h3 className="display mt-4 text-2xl leading-tight group-hover:text-brand-fg">{p.title}</h3>
                </Link>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5">
            <p className="eyebrow">Newsletter</p>
            <p className="display mt-4 mb-6 text-4xl">Una storia al mese, niente di più.</p>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </article>
  );
}
