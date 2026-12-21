import { cacheTag } from "next/cache";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { ARTICLES } from "@/data/mock-news";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import { MAX_FEATURED, isLive } from "@/lib/article-schedule";
import { readLocalArticles, readLocalGalleries, readLocalNavigation } from "@/lib/local-store";
import { cleanPhotos, isLiveGallery, sortGalleriesNewest } from "@/lib/galleries";
import { bylineToProfile } from "@/lib/authors";
import { hasVideo } from "@/lib/sanitize-html";
import { NAVIGATION_DOC, allSections, applyNavigation, cleanNavigation, linkItems } from "@/lib/navigation";
import {
  Article,
  AuthorProfile,
  BreakingNewsItem,
  Category,
  CategorySlug,
  Gallery,
  NavigationSettings,
} from "@/types/news";

/**
 * Public News Service Layer (Backed by Cloud Firestore)
 * -----------------------------------------------------
 * - When `NEXT_PUBLIC_FIREBASE_*` keys are configured, reads published articles
 *   directly from Cloud Firestore (`articles` collection) and caches results
 *   with Next.js 16 Cache Components (`cacheTag("news")`).
 * - Whenever an editor publishes, updates, or deletes an article in `/admin`,
 *   `/api/admin/revalidate` invalidates `"news"` so changes appear immediately.
 * - Falls back cleanly to the local preview store when Firebase keys are not set yet.
 */

function sortByNewest(articles: Article[]): Article[] {
  return [...articles].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

/**
 * Live stories with their section's display name added (so custom sections
 * show their name everywhere, including client components).
 */
async function loadPublishedArticles(): Promise<Article[]> {
  "use cache";
  cacheTag("news");
  const [articles, categories] = await Promise.all([loadRawArticles(), getCategories()]);
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  return articles.map((a) => ({ ...a, sectionName: names.get(a.category) ?? a.category }));
}

async function loadRawArticles(): Promise<Article[]> {
  if (isFirebaseConfigured) {
    try {
      const db = getFirebaseDb();
      if (db) {
        // Rules only allow public reads of live articles, so the query must
        // say the same thing. A 60 s margin absorbs server clock skew; the
        // cache (15 min) bounds how late a scheduled story appears.
        const liveCutoffMs = Date.now() - 60_000;
        const publishedQuery = query(
          collection(db, "articles"),
          where("status", "==", "published"),
          where("publishAtMs", "<=", liveCutoffMs)
        );
        const snapshot = await getDocs(publishedQuery);
        if (!snapshot.empty) {
          const firestoreArticles = snapshot.docs.map((docSnap) => ({
            ...(docSnap.data() as Article),
            id: docSnap.id,
          }));
          return sortByNewest(firestoreArticles);
        }
      }
    } catch (error) {
      console.error(
        "[news-service] Firestore query failed, using fallback articles:",
        error
      );
    }
    // If Firestore is connected but hasn't been seeded yet, display starter articles
    return sortByNewest(ARTICLES);
  }

  const localArticles = await readLocalArticles();
  const now = Date.now();
  return sortByNewest(localArticles.filter((article) => isLive(article, now)));
}

/** The menu arrangement saved on the admin Navigation page, if any. */
async function loadNavigation(): Promise<NavigationSettings | null> {
  if (!isFirebaseConfigured) return cleanNavigation(await readLocalNavigation());
  try {
    const db = getFirebaseDb();
    if (!db) return null;
    const snap = await getDoc(doc(db, ...NAVIGATION_DOC));
    return snap.exists() ? cleanNavigation(snap.data()) : null;
  } catch (error) {
    console.error("[news-service] Loading navigation failed:", error);
    return null;
  }
}

/** Every section (built-in and custom), in menu order (refreshes when an editor saves). */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag("news");
  const nav = await loadNavigation();
  return applyNavigation(allSections(nav), nav);
}

/** Menu items: sections plus custom links, in menu order. */
export async function getMenu(): Promise<Category[]> {
  "use cache";
  cacheTag("news");
  const nav = await loadNavigation();
  return applyNavigation([...allSections(nav), ...linkItems(nav)], nav);
}

export async function getCategoryBySlug(
  slug: string
): Promise<Category | undefined> {
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug);
}

export async function getAllArticles(): Promise<Article[]> {
  return loadPublishedArticles();
}

/**
 * Ticker headlines: stories marked Breaking, or the newest headlines when
 * none are (so the strip is never empty). `breaking` says which it is.
 */
export async function getBreakingNews(): Promise<BreakingNewsItem[]> {
  const articles = await loadPublishedArticles();
  const categories = await getCategories();
  const categoryNameMap = new Map(categories.map((c) => [c.slug, c.name]));

  const marked = articles.filter((article) => article.isBreaking);
  const breaking = marked.length > 0;
  const picked = breaking ? marked : articles.slice(0, 8);
  return picked.map((article) => ({
    breaking,
    id: `brk-${article.id}`,
    label: categoryNameMap.get(article.category) ?? article.category,
    headline: article.title,
    articleSlug: article.slug,
    publishedAt: article.publishedAt,
  }));
}

export async function getHeroStories(): Promise<{
  leadStory: Article;
  subHeroStories: Article[];
}> {
  const sorted = await loadPublishedArticles();
  const fallback = sortByNewest(ARTICLES);
  const pool = sorted.length > 0 ? sorted : fallback;

  const leadStory =
    pool.find((article) => article.isFeaturedHero) ?? pool[0];
  const subHeroCandidates = pool.filter(
    (article) => article.id !== leadStory.id && article.isSubHero
  );
  const subHeroStories =
    subHeroCandidates.length > 0
      ? subHeroCandidates.slice(0, 3)
      : pool.filter((article) => article.id !== leadStory.id).slice(0, 3);

  return { leadStory, subHeroStories };
}

export async function getTrendingArticles(limit = 5): Promise<Article[]> {
  const sorted = await loadPublishedArticles();
  const trending = sorted.filter((article) => article.isTrending);
  if (trending.length >= limit) {
    return trending.slice(0, limit);
  }
  const rest = sorted.filter((article) => !article.isTrending);
  return [...trending, ...rest].slice(0, limit);
}

export async function getLatestArticles(
  excludeIds: string[] = [],
  limit = 6
): Promise<Article[]> {
  const excluded = new Set(excludeIds);
  const sorted = await loadPublishedArticles();
  return sorted.filter((article) => !excluded.has(article.id)).slice(0, limit);
}

export async function getArticlesByCategory(
  categorySlug: CategorySlug
): Promise<Article[]> {
  const sorted = await loadPublishedArticles();
  return sorted.filter((article) => article.category === categorySlug);
}

export async function getArticleBySlug(
  slug: string
): Promise<Article | undefined> {
  const sorted = await loadPublishedArticles();
  return sorted.find((article) => article.slug === slug);
}

export async function getRelatedArticles(
  currentArticle: Article,
  limit = 3
): Promise<Article[]> {
  const sorted = await loadPublishedArticles();
  const sameCategory = sorted.filter(
    (article) =>
      article.category === currentArticle.category &&
      article.id !== currentArticle.id
  );

  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }

  const fallback = sorted.filter(
    (article) =>
      article.id !== currentArticle.id &&
      !sameCategory.some((item) => item.id === article.id)
  );

  return [...sameCategory, ...fallback].slice(0, limit);
}

async function loadAuthorProfiles(): Promise<AuthorProfile[]> {
  "use cache";
  cacheTag("news");
  if (!isFirebaseConfigured) return [];
  try {
    const db = getFirebaseDb();
    if (!db) return [];
    const snap = await getDocs(collection(db, "authors"));
    return snap.docs.map((d) => ({ ...(d.data() as AuthorProfile), slug: d.id }));
  } catch (error) {
    console.error("[news-service] Loading authors failed:", error);
    return [];
  }
}

/** Live photo galleries, newest first (same cache and refresh as stories). */
async function loadPublishedGalleries(): Promise<Gallery[]> {
  "use cache";
  cacheTag("news");
  let list: Gallery[] = [];
  if (isFirebaseConfigured) {
    try {
      const db = getFirebaseDb();
      if (!db) return [];
      // Must match the public read rule (published and already live).
      const snap = await getDocs(
        query(
          collection(db, "galleries"),
          where("status", "==", "published"),
          where("publishAtMs", "<=", Date.now() - 60_000)
        )
      );
      list = snap.docs.map((d) => ({ ...(d.data() as Gallery), id: d.id }));
    } catch (error) {
      console.error("[news-service] Loading galleries failed:", error);
      return [];
    }
  } else {
    const now = Date.now();
    list = (await readLocalGalleries()).filter((g) => isLiveGallery(g, now));
  }
  // Only safe image addresses reach the page, whatever is stored.
  return sortGalleriesNewest(
    list.map((g) => ({ ...g, photos: cleanPhotos(g.photos) })).filter((g) => g.photos.length > 0)
  );
}

export async function getGalleries(limit?: number): Promise<Gallery[]> {
  const list = await loadPublishedGalleries();
  return limit ? list.slice(0, limit) : list;
}

export async function getGalleryBySlug(slug: string): Promise<Gallery | undefined> {
  return (await loadPublishedGalleries()).find((g) => g.slug === slug);
}

/**
 * Every story, author and section address that currently has a page, for
 * the proxy's "is this a 404?" check. Same cached data as the pages, so the
 * two always agree. Only public, published data (the sitemap lists it too).
 */
export async function getKnownPageSlugs(): Promise<{
  articles: string[];
  authors: string[];
  categories: string[];
  galleries: string[];
}> {
  const [profiles, articles, categories, galleries] = await Promise.all([
    loadAuthorProfiles(),
    loadPublishedArticles(),
    getCategories(),
    loadPublishedGalleries(),
  ]);
  return {
    galleries: galleries.map((g) => g.slug),
    articles: articles.map((a) => a.slug),
    authors: [...new Set([...profiles.map((p) => p.slug), ...articles.map((a) => a.author.id)])],
    categories: categories.map((c) => c.slug),
  };
}

/**
 * Author page data: the managed profile if one exists, otherwise built
 * from their most recent live byline. Undefined if neither exists.
 */
export async function getAuthorPage(
  slug: string
): Promise<{ author: AuthorProfile; articles: Article[] } | undefined> {
  const [profiles, articles] = await Promise.all([
    loadAuthorProfiles(),
    loadPublishedArticles(),
  ]);
  const byAuthor = articles.filter((article) => article.author.id === slug);
  const profile = profiles.find((p) => p.slug === slug);
  if (profile) return { author: profile, articles: byAuthor };
  if (byAuthor.length > 0) return { author: bylineToProfile(byAuthor[0].author), articles: byAuthor };
  return undefined;
}

export interface HomepageData {
  /** Top carousel: up to four Featured stories (newest first), topped up with the newest. */
  featured: Article[];
  /** The six cards under the carousel (Side stories first). */
  secondary: Article[];
  /** Stories with a video in them, for the "Videos" row. */
  videos: Article[];
  /** Numbered "Latest" list. */
  latest: Article[];
  /** "In Focus" cards (stories marked Trending first). */
  focus: Article[];
  /** "News Digest" list. */
  digest: Article[];
  /** Latest Opinion pieces (up to 8; top-right column, not repeated elsewhere). */
  opinion: Article[];
  /** Newest publish time on the page. */
  updatedAt: string | null;
}

/**
 * Splits the live stories across the homepage sections so a story appears
 * in only one of them (except Opinion, which is its own column). With few
 * stories, later sections are simply shorter or empty.
 */
export async function getHomepage(): Promise<HomepageData> {
  const sorted = await loadPublishedArticles();
  const pool = sorted.length > 0 ? sorted : sortByNewest(ARTICLES);

  const opinion = pool.filter((a) => a.category === "opinion").slice(0, 8);
  const news = pool.filter((a) => a.category !== "opinion");
  const used = new Set<string>();
  const take = (candidates: Article[], count: number) => {
    // A flagged story is also in the plain list: skip repeats as we go.
    const picked: Article[] = [];
    for (const a of candidates) {
      if (picked.length >= count) break;
      if (used.has(a.id)) continue;
      used.add(a.id);
      picked.push(a);
    }
    return picked;
  };

  const featured = take([...news.filter((a) => a.isFeaturedHero), ...news], MAX_FEATURED);
  const secondary = take([...news.filter((a) => a.isSubHero), ...news], 6);
  const latest = take(news, 8);
  const videos = take(news.filter((a) => hasVideo(a.contentHtml)), 4);
  const focus = take([...news.filter((a) => a.isTrending), ...news], 3);
  const digest = take(news, 4);

  return {
    featured,
    secondary,
    videos,
    latest,
    focus,
    digest,
    opinion,
    updatedAt: pool[0]?.publishedAt ?? null,
  };
}
