import type { MetadataRoute } from "next";
import { getAllArticles, getCategories, getGalleries } from "@/lib/news-service";
import { galleryPath } from "@/lib/galleries";
import { absoluteUrl, articlePath } from "@/lib/seo";

/** Every live story, section and author page. Refreshes with the news cache. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories, galleries] = await Promise.all([getAllArticles(), getCategories(), getGalleries()]);
  const newest = articles[0]?.updatedAt || articles[0]?.publishedAt;

  const latestBy = new Map<string, string>();
  const authors = new Map<string, string>();
  for (const article of articles) {
    const changed = article.updatedAt || article.publishedAt;
    if (!latestBy.has(article.category) || changed > latestBy.get(article.category)!) {
      latestBy.set(article.category, changed);
    }
    if (article.author.id && (!authors.has(article.author.id) || changed > authors.get(article.author.id)!)) {
      authors.set(article.author.id, changed);
    }
  }

  return [
    { url: absoluteUrl("/"), lastModified: newest, changeFrequency: "hourly", priority: 1 },
    ...["/about", "/contact", "/editorial-policy"].map((path) => ({
      url: absoluteUrl(path),
      lastModified: new Date("2026-12-19"),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...categories.map((category) => ({
      url: absoluteUrl(`/category/${category.slug}`),
      lastModified: latestBy.get(category.slug),
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    ...articles.map((article) => ({
      url: absoluteUrl(articlePath(article)),
      lastModified: article.updatedAt || article.publishedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: article.imageUrl && !article.imageUrl.endsWith(".svg") ? [absoluteUrl(article.imageUrl)] : undefined,
    })),
    ...(galleries.length > 0
      ? [
          {
            url: absoluteUrl("/gallery"),
            lastModified: galleries[0].updatedAt || galleries[0].publishedAt,
            changeFrequency: "daily" as const,
            priority: 0.6,
          },
        ]
      : []),
    ...galleries.map((gallery) => ({
      url: absoluteUrl(galleryPath(gallery)),
      lastModified: gallery.updatedAt || gallery.publishedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
      images: gallery.photos.filter((p) => !p.url.endsWith(".svg")).slice(0, 100).map((p) => absoluteUrl(p.url)),
    })),
    ...[...authors].map(([id, changed]) => ({
      url: absoluteUrl(`/author/${encodeURIComponent(id)}`),
      lastModified: changed,
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];
}
