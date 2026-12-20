import type { Redirect } from "next/dist/lib/load-custom-routes";

/**
 * Addresses from the old WordPress site (theunfilteredmanch.com) that Google
 * has indexed or other sites link to, sent permanently to their new home.
 * Old story addresses (/<post-slug>/) and uploaded files
 * (/wp-content/uploads/...) are handled in src/proxy.ts.
 *
 * Next.js first drops a trailing slash (/travel/ → /travel), then these apply.
 */

/** Old WordPress pages that were section landing pages. */
const OLD_PAGES: Record<string, string> = {
  blog: "/",
  entertainment: "/category/entertainment",
  travel: "/category/travel",
  fashion: "/category/fashion",
  lifestyle: "/category/lifestyle",
  podcast: "/category/podcast",
  startups: "/category/business",
  // A video-only post that wasn't carried over.
  "watch-our-video": "/",
};

/** Old category names that differ from the new section names (same mapping as the import). */
const OLD_CATEGORIES: Record<string, string> = {
  "political-news": "politics",
  india: "politics",
  tech: "technology",
  stories: "culture",
  uncategorized: "culture",
  education: "culture",
};

/** Old author archive names that differ from the new ones. */
const OLD_AUTHORS: Record<string, string> = {
  adm_5a7108: "the-unfiltered-manch",
};

export const legacyRedirects: Redirect[] = [
  ...Object.entries(OLD_PAGES).map(([from, to]) => ({ source: `/${from}`, destination: to, permanent: true })),

  // Sub-category and renamed categories, then numbered pages of any category.
  { source: "/category/lifestyle/education", destination: "/category/culture", permanent: true },
  ...Object.entries(OLD_CATEGORIES).map(([from, to]) => ({
    source: `/category/${from}`,
    destination: `/category/${to}`,
    permanent: true,
  })),
  { source: "/category/:slug/page/:n", destination: "/category/:slug", permanent: true },

  ...Object.entries(OLD_AUTHORS).map(([from, to]) => ({
    source: `/author/${from}`,
    destination: `/author/${to}`,
    permanent: true,
  })),
  { source: "/author/:slug/page/:n", destination: "/author/:slug", permanent: true },

  // Home page numbering.
  { source: "/page/:n", destination: "/", permanent: true },

  // Feeds: site feed, comments feed, per-story comment feeds.
  { source: "/feed", destination: "/feed.xml", permanent: true },
  { source: "/feed/:kind", destination: "/feed.xml", permanent: true },
  { source: "/rss", destination: "/feed.xml", permanent: true },
  { source: "/comments/feed", destination: "/feed.xml", permanent: true },
  { source: "/:slug/feed", destination: "/:slug", permanent: true },

  // WordPress sitemaps (Google may still have them on file).
  { source: "/wp-sitemap.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/wp-sitemap-:part.xml", destination: "/sitemap.xml", permanent: true },
  { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },

  // Old admin bookmarks.
  { source: "/wp-login.php", destination: "/admin/login", permanent: true },
  { source: "/wp-admin", destination: "/admin/login", permanent: true },
  { source: "/wp-admin/:path*", destination: "/admin/login", permanent: true },
];
