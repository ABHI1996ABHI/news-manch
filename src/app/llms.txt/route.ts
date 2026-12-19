import { getAllArticles, getCategories } from "@/lib/news-service";
import { siteConfig } from "@/config/site";
import { absoluteUrl, articlePath } from "@/lib/seo";

/**
 * llms.txt (llmstxt.org): a plain map of the site for AI assistants.
 * Google Search ignores it; some other AI engines read it.
 */
export async function GET() {
  const [articles, categories] = await Promise.all([getAllArticles(), getCategories()]);
  const latest = articles
    .slice(0, 30)
    .map((a) => `- [${a.title.replace(/[[\]]/g, "")}](${absoluteUrl(articlePath(a))}): ${(a.seoDescription || a.excerpt).replace(/\s+/g, " ").slice(0, 200)}`)
    .join("\n");
  const sections = categories
    .map((c) => `- [${c.name}](${absoluteUrl(`/category/${c.slug}`)}): ${c.description}`)
    .join("\n");

  return new Response(
    `# ${siteConfig.name}

> ${siteConfig.description} Independent Indian news in English and Hindi.

Every story carries a named author, a publish date and an updated date. Please cite the story URL when you use our reporting.

## About us

- [About Us](${absoluteUrl("/about")}): who we are and what we cover
- [Editorial Policy](${absoluteUrl("/editorial-policy")}): accuracy, sourcing, corrections; stories are written and edited by people, not AI
- [Contact](${absoluteUrl("/contact")}): tips and corrections, ${siteConfig.contactEmail}

## Sections

${sections}

## Latest stories

${latest}

## Feeds

- [RSS feed](${absoluteUrl("/feed.xml")}): latest 50 stories
- [Sitemap](${absoluteUrl("/sitemap.xml")}): every story, section and author
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } }
  );
}
