import type { MetadataRoute } from "next";
import { POSTS } from "@/content/posts";
import { listApartments } from "@/lib/data/apartments";
import { env } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  const apartments = await listApartments();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/appartamenti`, changeFrequency: "daily", priority: 0.9 },
    ...apartments.map((a) => ({ url: `${base}/appartamenti/${a.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.6 },
    ...POSTS.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.date, priority: 0.5 })),
    { url: `${base}/contatti`, priority: 0.5 },
    { url: `${base}/privacy`, priority: 0.2 },
  ];
}
