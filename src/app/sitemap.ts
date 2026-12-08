import type { MetadataRoute } from "next";
import { getCatalog, getCategories } from "@/features/catalog/queries";
import { institutionalPages } from "@/content/pages";
import { storeConfig } from "@/config/store";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = storeConfig.url;
  const [products, categories] = await Promise.all([getCatalog(), getCategories()]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/produtos`, changeFrequency: "daily", priority: 0.9 },
    ...categories.map((c) => ({ url: `${base}/produtos?categoria=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/produtos/${p.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...institutionalPages.map((p) => ({ url: `${base}/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.3 })),
    { url: `${base}/garantia`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contato`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
