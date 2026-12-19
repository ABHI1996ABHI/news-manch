import { getAllArticles } from "@/lib/news-service";
import { siteConfig } from "@/config/site";
import { absoluteUrl, articleLanguage, articlePath, xmlEscape } from "@/lib/seo";

// Google News sitemap: stories first published in the last 48 hours
// (developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap).
const WINDOW_MS = 48 * 60 * 60 * 1000;

export async function GET() {
  const articles = await getAllArticles();
  const cutoff = Date.now() - WINDOW_MS;
  const recent = articles.filter((a) => Date.parse(a.publishedAt) >= cutoff).slice(0, 1000);

  const urls = recent
    .map(
      (a) => `  <url>
    <loc>${xmlEscape(absoluteUrl(articlePath(a)))}</loc>
    <news:news>
      <news:publication>
        <news:name>${xmlEscape(siteConfig.name)}</news:name>
        <news:language>${articleLanguage(a)}</news:language>
      </news:publication>
      <news:publication_date>${xmlEscape(a.publishedAt)}</news:publication_date>
      <news:title>${xmlEscape(a.title)}</news:title>
    </news:news>
  </url>`
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } }
  );
}
