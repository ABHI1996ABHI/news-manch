import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { ARTICLES } from "@/data/mock-news";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  estimateReadingTimeMinutes,
  htmlToParagraphs,
  paragraphsToHtml,
  sanitizeArticleHtml,
} from "@/lib/sanitize-html";
import { Article, ArticleInput } from "@/types/news";

const ARTICLES_COLLECTION = "articles";

function sortNewest(articles: Article[]): Article[] {
  return [...articles].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

async function triggerPublicRevalidation(): Promise<void> {
  try {
    // The route only accepts a verified admin's Firebase ID token (or the
    // local preview cookie when Firebase isn't configured).
    const idToken = await getFirebaseAuth()?.currentUser?.getIdToken();
    await fetch("/api/admin/revalidate", {
      method: "POST",
      headers: idToken ? { Authorization: `Bearer ${idToken}` } : undefined,
    });
  } catch {
    // Non-fatal in client context
  }
}

function createArticlePayload(
  input: ArticleInput,
  existing?: Article
): Article {
  const cleanHtml = sanitizeArticleHtml(input.contentHtml);
  // `content` is the plain-text fallback; Firestore rules allow at most 200
  // items of 20,000 chars. The full article always lives in contentHtml.
  const paragraphs = htmlToParagraphs(cleanHtml)
    .slice(0, 200)
    .map((p) => p.slice(0, 20000));
  const nowIso = new Date().toISOString();

  const initials =
    input.authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "ED";

  const record: Article = {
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
    category: input.category,
    author: {
      id: existing?.author.id ?? `author-${initials.toLowerCase()}`,
      name: input.authorName.trim() || "Editorial Desk",
      role: input.authorRole.trim() || "Staff Correspondent",
      avatarInitials: initials,
      bio:
        input.authorBio?.trim() ||
        existing?.author.bio ||
        `${input.authorName.trim() || "Editorial Desk"} reports for The Daily Chronicle.`,
    },
    status: input.status,
    publishedAt: existing?.publishedAt ?? nowIso,
    updatedAt: nowIso,
    readingTimeMinutes:
      input.readingTimeMinutes && input.readingTimeMinutes > 0
        ? input.readingTimeMinutes
        : estimateReadingTimeMinutes(cleanHtml),
    imageUrl: input.imageUrl.trim() || "/images/articles/energy-grid.svg",
    imageCaption:
      input.imageCaption.trim() ||
      "Editorial illustration for The Daily Chronicle.",
    tags: input.tags,
    isFeaturedHero: input.isFeaturedHero,
    isSubHero: input.isSubHero,
    isBreaking: input.isBreaking,
    isTrending: input.isTrending,
  };

  if (input.pullQuote?.trim()) {
    record.pullQuote = input.pullQuote.trim();
  }

  return record;
}

/**
 * Fetches all CMS articles (both published and drafts) from Cloud Firestore
 * when Firebase is configured, or from the local dev preview API otherwise.
 */
export async function fetchAllCmsArticles(): Promise<Article[]> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) return [];
    const snapshot = await getDocs(collection(db, ARTICLES_COLLECTION));
    const items = snapshot.docs.map((docSnap) => ({
      ...(docSnap.data() as Article),
      id: docSnap.id,
    }));
    return sortNewest(items);
  }

  const res = await fetch("/api/admin/local-articles", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load articles");
  const data = (await res.json()) as { articles: Article[] };
  return sortNewest(data.articles);
}

export async function fetchCmsArticleById(
  id: string
): Promise<Article | null> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) return null;
    const snap = await getDoc(doc(db, ARTICLES_COLLECTION, id));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Article), id: snap.id };
  }

  const all = await fetchAllCmsArticles();
  return all.find((item) => item.id === id) ?? null;
}

export async function createCmsArticle(input: ArticleInput): Promise<Article> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) throw new Error("Firestore is not initialized");

    const allExisting = await fetchAllCmsArticles();
    if (allExisting.some((item) => item.slug === input.slug)) {
      throw new Error(`An article with slug "${input.slug}" already exists.`);
    }

    const article = createArticlePayload(input);
    const batch = writeBatch(db);

    // If setting a new Featured Lead Hero, clear previous lead hero flag
    if (article.isFeaturedHero) {
      for (const item of allExisting) {
        if (item.isFeaturedHero) {
          batch.update(doc(db, ARTICLES_COLLECTION, item.id), {
            isFeaturedHero: false,
          });
        }
      }
    }

    batch.set(doc(db, ARTICLES_COLLECTION, article.id), article);
    await batch.commit();
    await triggerPublicRevalidation();
    return article;
  }

  const res = await fetch("/api/admin/local-articles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error || "Failed to create article");
  return payload.article as Article;
}

export async function updateCmsArticle(
  id: string,
  input: ArticleInput
): Promise<Article> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) throw new Error("Firestore is not initialized");

    const allExisting = await fetchAllCmsArticles();
    const existing = allExisting.find((item) => item.id === id);
    if (!existing) throw new Error("Article not found in Firestore");

    if (
      allExisting.some((item) => item.slug === input.slug && item.id !== id)
    ) {
      throw new Error(`Another article already uses slug "${input.slug}".`);
    }

    const updated = createArticlePayload(input, existing);
    const batch = writeBatch(db);

    if (updated.isFeaturedHero) {
      for (const item of allExisting) {
        if (item.id !== id && item.isFeaturedHero) {
          batch.update(doc(db, ARTICLES_COLLECTION, item.id), {
            isFeaturedHero: false,
          });
        }
      }
    }

    batch.set(doc(db, ARTICLES_COLLECTION, id), updated);
    await batch.commit();
    await triggerPublicRevalidation();
    return updated;
  }

  const res = await fetch(`/api/admin/local-articles/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error || "Failed to update article");
  return payload.article as Article;
}

export async function patchCmsArticleFlags(
  id: string,
  patch: Partial<
    Pick<
      Article,
      "status" | "isFeaturedHero" | "isSubHero" | "isBreaking" | "isTrending"
    >
  >
): Promise<void> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) throw new Error("Firestore is not initialized");

    if (patch.isFeaturedHero) {
      const allExisting = await fetchAllCmsArticles();
      const batch = writeBatch(db);
      for (const item of allExisting) {
        if (item.id !== id && item.isFeaturedHero) {
          batch.update(doc(db, ARTICLES_COLLECTION, item.id), {
            isFeaturedHero: false,
          });
        }
      }
      batch.update(doc(db, ARTICLES_COLLECTION, id), {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, ARTICLES_COLLECTION, id), {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
    }

    await triggerPublicRevalidation();
    return;
  }

  const res = await fetch(`/api/admin/local-articles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to update article flags");
  }
}

export async function deleteCmsArticle(id: string): Promise<void> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) throw new Error("Firestore is not initialized");
    await deleteDoc(doc(db, ARTICLES_COLLECTION, id));
    await triggerPublicRevalidation();
    return;
  }

  const res = await fetch(`/api/admin/local-articles/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || "Failed to delete article");
  }
}

/**
 * Seeds the 14 starter sample articles into Cloud Firestore in a single batch.
 */
export async function seedFirestoreWithSampleArticles(): Promise<number> {
  if (!isFirebaseConfigured) {
    throw new Error("Configure Firebase keys in .env.local before seeding Firestore.");
  }
  const db = getFirebaseDb();
  if (!db) throw new Error("Firestore is not initialized");

  const batch = writeBatch(db);
  for (const seed of ARTICLES) {
    const record: Article = {
      ...seed,
      status: "published",
      contentHtml:
        seed.contentHtml ?? paragraphsToHtml(seed.content, seed.pullQuote),
      updatedAt: new Date().toISOString(),
    };
    // Remove undefined keys for Firestore strict serialization
    if (!record.pullQuote) {
      delete record.pullQuote;
    }
    batch.set(doc(db, ARTICLES_COLLECTION, record.id), record);
  }
  await batch.commit();
  await triggerPublicRevalidation();
  return ARTICLES.length;
}
