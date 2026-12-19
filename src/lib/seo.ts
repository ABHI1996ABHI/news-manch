import { siteConfig } from "@/config/site";
import type { Article } from "@/types/news";

/**
 * Search-engine helpers shared by pages, sitemaps and feeds.
 *
 * Indexing is opt-in: only the production backend sets SEARCH_INDEXING=on
 * (apphosting.production.yaml). Staging and local builds tell every crawler
 * to stay out, so the staging copy never competes with the real site.
 */
export const isIndexable = process.env.SEARCH_INDEXING === "on";

export const PUBLISHER_ID = `${siteConfig.url}/#publisher`;
export const WEBSITE_ID = `${siteConfig.url}/#website`;
export const LOGO_URL = `${siteConfig.url}/brand/the-unfiltered-manch-logo-v2.webp`;

/** Absolute URL for a site path or an already-absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, siteConfig.url).toString();
}

export function articlePath(article: Pick<Article, "slug">): string {
  return `/article/${article.slug}`;
}

const DEVANAGARI = /[ऀ-ॿ]/g;

/** "hi" when the headline is mostly Devanagari, else "en". */
export function articleLanguage(article: Pick<Article, "title">): "hi" | "en" {
  const letters = article.title.replace(/[^\p{L}]/gu, "");
  if (!letters) return "en";
  const hindi = article.title.match(DEVANAGARI)?.length ?? 0;
  return hindi / letters.length >= 0.5 ? "hi" : "en";
}

/** Plain text of story HTML, for word counts and feeds. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function articleText(article: Pick<Article, "contentHtml" | "content">): string {
  return article.contentHtml ? htmlToText(article.contentHtml) : article.content.join(" ");
}

export function wordCount(text: string): number {
  return text ? text.split(/\s+/).length : 0;
}

/** The newsroom itself: referenced by id from every page's structured data. */
export function publisherJsonLd() {
  return {
    "@type": "NewsMediaOrganization",
    "@id": PUBLISHER_ID,
    name: siteConfig.name,
    alternateName: siteConfig.shortName,
    url: siteConfig.url,
    slogan: siteConfig.tagline,
    description: siteConfig.description,
    logo: { "@type": "ImageObject", url: LOGO_URL, width: 1022, height: 718 },
    areaServed: "IN",
    knowsLanguage: ["en", "hi"],
    email: siteConfig.contactEmail,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "newsroom",
      email: siteConfig.contactEmail,
      url: absoluteUrl("/contact"),
      availableLanguage: ["en", "hi"],
    },
    // Policy pages Google News and other engines look for.
    publishingPrinciples: absoluteUrl("/editorial-policy"),
    ethicsPolicy: absoluteUrl("/editorial-policy#independence"),
    verificationFactCheckingPolicy: absoluteUrl("/editorial-policy#accuracy"),
    correctionsPolicy: absoluteUrl("/editorial-policy#corrections"),
    unnamedSourcesPolicy: absoluteUrl("/editorial-policy#sources"),
    masthead: absoluteUrl("/about"),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Serialises JSON-LD for a <script> tag; "<" escaped so text can't close it. */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Escapes text for XML feeds and sitemaps. */
export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Characters XML 1.0 forbids.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "");
}
