import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ARTICLES } from "@/data/mock-news";
import {
  estimateReadingTimeMinutes,
  htmlToParagraphs,
  paragraphsToHtml,
  sanitizeArticleHtml,
  slugifyHeadline,
} from "@/lib/sanitize-html";
import { authorInitials } from "@/lib/authors";
import { resolvePublishTime } from "@/lib/article-schedule";
import { Article, ArticleInput, Gallery } from "@/types/news";
import { parseHashtags, parseKeywords } from "@/lib/seo-terms";

const nonEmpty = (list: string[]) => (list.length ? list : undefined);

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "local-preview-articles.json");

function normalizeSeedArticles(): Article[] {
  return ARTICLES.map((article) => ({
    ...article,
    status: article.status ?? "published",
    contentHtml:
      article.contentHtml ??
      paragraphsToHtml(article.content, article.pullQuote),
  }));
}

export async function readLocalArticles(): Promise<Article[]> {
  try {
    const raw = await readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Article[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Initialize local store on first read or missing file
  }

  const seeded = normalizeSeedArticles();
  await writeLocalArticles(seeded);
  return seeded;
}

export async function writeLocalArticles(articles: Article[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_FILE, JSON.stringify(articles, null, 2), "utf8");
}

export function buildArticleRecord(
  input: ArticleInput,
  existing?: Article
): Article {
  const cleanHtml = sanitizeArticleHtml(input.contentHtml);
  const paragraphs = htmlToParagraphs(cleanHtml);
  const nowIso = new Date().toISOString();

  const initials = authorInitials(input.authorName);

  return {
    id: existing?.id ?? `art-${Date.now()}`,
    slug: input.slug,
    title: input.title.trim(),
    subtitle: input.subtitle.trim(),
    excerpt:
      input.excerpt.trim() ||
      paragraphs[0]?.slice(0, 200) ||
      input.subtitle.trim(),
    content: paragraphs.length > 0 ? paragraphs : [input.subtitle.trim()],
    contentHtml: cleanHtml,
    pullQuote: input.pullQuote?.trim() || undefined,
    category: input.category,
    author: {
      // Managed author → its slug; custom byline → derived from the name.
      id:
        input.authorId?.trim() ||
        `author-${slugifyHeadline(input.authorName) || initials.toLowerCase()}`,
      name: input.authorName.trim() || "Editorial Desk",
      role: input.authorRole.trim() || "Staff Correspondent",
      avatarInitials: initials,
      bio:
        input.authorBio?.trim() ||
        existing?.author.bio ||
        `${input.authorName.trim() || "Editorial Desk"} reports for The Unfiltered Manch.`,
      ...(input.authorPhotoUrl?.trim()
        ? { photoUrl: input.authorPhotoUrl.trim() }
        : {}),
    },
    status: input.status,
    ...resolvePublishTime(input, existing),
    updatedAt: nowIso,
    readingTimeMinutes:
      input.readingTimeMinutes && input.readingTimeMinutes > 0
        ? input.readingTimeMinutes
        : estimateReadingTimeMinutes(cleanHtml),
    imageUrl: input.imageUrl.trim() || "/images/articles/energy-grid.svg",
    imageCaption:
      input.imageCaption.trim() || "Editorial illustration for The Unfiltered Manch.",
    tags: input.tags,
    isFeaturedHero: input.isFeaturedHero,
    isSubHero: input.isSubHero,
    isBreaking: input.isBreaking,
    isTrending: input.isTrending,
    seoTitle: input.seoTitle?.trim().slice(0, 120) || undefined,
    seoDescription: input.seoDescription?.trim().slice(0, 320) || undefined,
    seoKeywords: nonEmpty(parseKeywords(input.seoKeywords)),
    hashtags: nonEmpty(parseHashtags(input.hashtags)),
  };
}

// ---------------------------------------------------------------------------
// Photo galleries (local preview only; deployed sites use Firestore).
// ---------------------------------------------------------------------------

const GALLERY_FILE = path.join(DATA_DIR, "local-preview-galleries.json");

export async function readLocalGalleries(): Promise<Gallery[]> {
  try {
    const parsed = JSON.parse(await readFile(GALLERY_FILE, "utf8"));
    return Array.isArray(parsed) ? (parsed as Gallery[]) : [];
  } catch {
    return [];
  }
}

export async function writeLocalGalleries(galleries: Gallery[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(GALLERY_FILE, JSON.stringify(galleries, null, 2), "utf8");
}

// Menu arrangement (local preview only; deployed sites use Firestore).
const NAVIGATION_FILE = path.join(DATA_DIR, "local-preview-navigation.json");

export async function readLocalNavigation(): Promise<unknown> {
  try {
    return JSON.parse(await readFile(NAVIGATION_FILE, "utf8"));
  } catch {
    return null;
  }
}

export async function writeLocalNavigation(nav: unknown): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(NAVIGATION_FILE, JSON.stringify(nav, null, 2), "utf8");
}
