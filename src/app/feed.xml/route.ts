import { getAllArticles, getCategories } from "@/lib/news-service";
import { siteConfig } from "@/config/site";
import { absoluteUrl, articlePath, isIndexable, xmlEscape } from "@/lib/seo";

/** RSS 2.0 feed of the latest 50 stories, for readers, aggregators and AI search. */
export async function GET() {
  const [articles, categories] = await Promise.all([getAllArticles(), getCategories()]);
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  const items = articles
    .slice(0, 50)
    .map((a) => {
      const url = absoluteUrl(articlePath(a));
      const image =
        a.imageUrl && !a.imageUrl.endsWith(".svg")
          ? `\n      <media:content url="${xmlEscape(absoluteUrl(a.imageUrl))}" medium="image"/>`
          : "";
      return `    <item>
      <title>${xmlEscape(a.title)}</title>
      <link>${xmlEscape(url)}</link>
      <guid isPermaLink="true">${xmlEscape(url)}</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <dc:creator>${xmlEscape(a.author.name)}</dc:creator>
      <category>${xmlEscape(names.get(a.category) ?? a.category)}</category>
      <description>${xmlEscape(a.seoDescription || a.excerpt)}</description>${image}
    </item>`;
    })
    .join("\n");

  const lastBuild = articles[0] ? new Date(articles[0].updatedAt || articles[0].publishedAt).toUTCString() : "";
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${xmlEscape(siteConfig.name)}</title>
    <link>${xmlEscape(siteConfig.url)}</link>
    <description>${xmlEscape(siteConfig.description)}</description>
    <language>en-IN</language>
    <atom:link href="${xmlEscape(absoluteUrl("/feed.xml"))}" rel="self" type="application/rss+xml"/>${lastBuild ? `\n    <lastBuildDate>${lastBuild}</lastBuildDate>` : ""}
${items}
  </channel>
</rss>
`,
    {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        ...(isIndexable ? {} : { "X-Robots-Tag": "noindex" }),
      },
    }
  );
}
