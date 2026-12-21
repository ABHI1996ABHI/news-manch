import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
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
  slugifyHeadline,
} from "@/lib/sanitize-html";
import {
  AUTHOR_SLUG_PATTERN,
  authorInitials,
  profileToByline,
} from "@/lib/authors";
import { featuredToClear, publishTimeMs, resolvePublishTime } from "@/lib/article-schedule";
import { Article, ArticleInput, AuthorProfile, Gallery, GalleryInput, NavigationSettings } from "@/types/news";
import { buildGalleryRecord, galleryInputError, sortGalleriesNewest } from "@/lib/galleries";
import { NAVIGATION_DOC, cleanLinks, cleanNavigation, cleanSections } from "@/lib/navigation";
import { parseHashtags, parseKeywords } from "@/lib/seo-terms";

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

  const initials = authorInitials(input.authorName);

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
      input.imageCaption.trim() ||
      "Editorial illustration for The Unfiltered Manch.",
    tags: input.tags,
    isFeaturedHero: input.isFeaturedHero,
    isSubHero: input.isSubHero,
    isBreaking: input.isBreaking,
    isTrending: input.isTrending,
  };

  if (input.pullQuote?.trim()) {
    record.pullQuote = input.pullQuote.trim();
  }
  if (input.seoTitle?.trim()) {
    record.seoTitle = input.seoTitle.trim().slice(0, 120);
  }
  if (input.seoDescription?.trim()) {
    record.seoDescription = input.seoDescription.trim().slice(0, 320);
  }
  const seoKeywords = parseKeywords(input.seoKeywords);
  if (seoKeywords.length) record.seoKeywords = seoKeywords;
  const hashtags = parseHashtags(input.hashtags);
  if (hashtags.length) record.hashtags = hashtags;

  return record;
}

/**
 * Articles saved before scheduling existed have no `publishAtMs`; the public
 * rules require it, so add it once (from publishedAt). Best-effort.
 */
async function backfillPublishTimes(items: Article[]): Promise<void> {
  const db = getFirebaseDb();
  const missing = items.filter((item) => typeof item.publishAtMs !== "number");
  if (!db || missing.length === 0) return;
  for (const item of missing) {
    const ms = publishTimeMs(item);
    item.publishAtMs = ms;
    try {
      await updateDoc(doc(db, ARTICLES_COLLECTION, item.id), { publishAtMs: ms });
    } catch {
      // e.g. a legacy doc that no longer passes validation; leave it.
    }
  }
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
    await backfillPublishTimes(items);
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

    // Keep at most MAX_FEATURED featured stories (oldest drop off).
    if (article.isFeaturedHero) {
      for (const clearId of featuredToClear(allExisting, article.id)) {
        batch.update(doc(db, ARTICLES_COLLECTION, clearId), { isFeaturedHero: false });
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
      for (const clearId of featuredToClear(allExisting, id)) {
        batch.update(doc(db, ARTICLES_COLLECTION, clearId), { isFeaturedHero: false });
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

export type ArticleFlagPatch = Partial<
  Pick<
    Article,
    | "status"
    | "isFeaturedHero"
    | "isSubHero"
    | "isBreaking"
    | "isTrending"
    | "publishAtMs"
    | "publishedAt"
  >
>;

/**
 * Quick edits from the article list. Pass `current` so that publishing a
 * draft sets its publish time to now (unless it is scheduled for later).
 */
export async function patchCmsArticleFlags(
  id: string,
  patch: ArticleFlagPatch,
  current?: Article
): Promise<ArticleFlagPatch> {
  if (isFirebaseConfigured) {
    const db = getFirebaseDb();
    if (!db) throw new Error("Firestore is not initialized");

    if (patch.status === "published" && current) {
      const scheduledAhead = publishTimeMs(current) > Date.now();
      if (current.status === "draft" && !scheduledAhead) {
        const now = Date.now();
        patch = { ...patch, publishAtMs: now, publishedAt: new Date(now).toISOString() };
      }
    }

    if (patch.isFeaturedHero) {
      const allExisting = await fetchAllCmsArticles();
      const batch = writeBatch(db);
      for (const clearId of featuredToClear(allExisting, id)) {
        batch.update(doc(db, ARTICLES_COLLECTION, clearId), { isFeaturedHero: false });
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
    return patch;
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
  return patch;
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
 * Seeds the starter sample articles into Cloud Firestore in a single batch.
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
      publishAtMs: publishTimeMs(seed),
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

/** Maps a stored article back to editor input (used by Duplicate). */
export function articleToInput(article: Article): ArticleInput {
  return {
    slug: article.slug,
    title: article.title,
    subtitle: article.subtitle,
    excerpt: article.excerpt,
    contentHtml:
      article.contentHtml ?? paragraphsToHtml(article.content, article.pullQuote),
    pullQuote: article.pullQuote,
    category: article.category,
    authorId: article.author.id,
    authorPhotoUrl: article.author.photoUrl,
    authorName: article.author.name,
    authorRole: article.author.role,
    authorBio: article.author.bio,
    status: article.status ?? "published",
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    seoKeywords: article.seoKeywords,
    hashtags: article.hashtags,
    readingTimeMinutes: article.readingTimeMinutes,
    imageUrl: article.imageUrl,
    imageCaption: article.imageCaption,
    tags: article.tags,
    isFeaturedHero: Boolean(article.isFeaturedHero),
    isSubHero: Boolean(article.isSubHero),
    isBreaking: Boolean(article.isBreaking),
    isTrending: Boolean(article.isTrending),
  };
}

/**
 * Creates a draft copy ("Copy of …", unique slug, no front-page flags).
 */
export async function duplicateCmsArticle(
  article: Article,
  existingSlugs: Iterable<string>
): Promise<Article> {
  const taken = new Set(existingSlugs);
  const base = `${article.slug}-copy`.slice(0, 190);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

  return createCmsArticle({
    ...articleToInput(article),
    slug,
    title: `Copy of ${article.title}`.slice(0, 300),
    status: "draft",
    publishAt: undefined,
    isFeaturedHero: false,
    isSubHero: false,
    isBreaking: false,
    isTrending: false,
  });
}

// ---------------------------------------------------------------------------
// Authors (Firestore authors/{slug}) — managed in Admin › Authors.
// ---------------------------------------------------------------------------

const AUTHORS_COLLECTION = "authors";

function requireDb() {
  if (!isFirebaseConfigured) {
    throw new Error("This needs Firebase (use the staging or live site).");
  }
  const db = getFirebaseDb();
  if (!db) throw new Error("Firestore is not initialized");
  return db;
}

export async function fetchCmsAuthors(): Promise<AuthorProfile[]> {
  if (!isFirebaseConfigured) return [];
  const db = requireDb();
  const snap = await getDocs(collection(db, AUTHORS_COLLECTION));
  return snap.docs
    .map((d) => ({ ...(d.data() as AuthorProfile), slug: d.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchCmsAuthor(slug: string): Promise<AuthorProfile | null> {
  const db = requireDb();
  const snap = await getDoc(doc(db, AUTHORS_COLLECTION, slug));
  return snap.exists() ? { ...(snap.data() as AuthorProfile), slug: snap.id } : null;
}

/** Firestore rejects `undefined`; drop empty optional fields. */
function cleanProfile(profile: AuthorProfile, nowIso: string, createdAt?: string): AuthorProfile {
  const social = Object.fromEntries(
    Object.entries(profile.social ?? {}).filter(([, v]) => typeof v === "string" && v)
  );
  const out: AuthorProfile = {
    slug: profile.slug,
    name: profile.name.trim(),
    role: profile.role.trim(),
    bio: profile.bio.trim(),
    social,
    createdAt: createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  if (profile.photoUrl?.trim()) out.photoUrl = profile.photoUrl.trim();
  return out;
}

/**
 * Creates or updates an author. On update, the byline copy stored inside
 * each of their articles is refreshed too, so name/photo/bio changes show
 * everywhere. Returns how many articles were updated.
 */
export async function saveCmsAuthor(
  profile: AuthorProfile,
  mode: "create" | "edit"
): Promise<number> {
  const db = requireDb();
  if (!AUTHOR_SLUG_PATTERN.test(profile.slug)) {
    throw new Error("The profile address may only use a-z, 0-9 and hyphens.");
  }
  const ref = doc(db, AUTHORS_COLLECTION, profile.slug);
  const existing = await getDoc(ref);
  if (mode === "create" && existing.exists()) {
    throw new Error(`An author with the address "${profile.slug}" already exists.`);
  }
  const nowIso = new Date().toISOString();
  const record = cleanProfile(
    profile,
    nowIso,
    existing.exists() ? (existing.data() as AuthorProfile).createdAt : undefined
  );

  const articles =
    mode === "edit"
      ? (await fetchAllCmsArticles()).filter((a) => a.author.id === profile.slug)
      : [];
  const byline = profileToByline(record);

  // Firestore batches hold 500 writes.
  let batch = writeBatch(db);
  let count = 0;
  batch.set(ref, record);
  count++;
  for (const article of articles) {
    batch.update(doc(db, ARTICLES_COLLECTION, article.id), { author: byline });
    if (++count === 500) {
      await batch.commit();
      batch = writeBatch(db);
      count = 0;
    }
  }
  if (count > 0) await batch.commit();
  if (articles.length > 0) await triggerPublicRevalidation();
  return articles.length;
}

/** Deletes the profile. Articles keep their byline (without a profile page link). */
export async function deleteCmsAuthor(slug: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, AUTHORS_COLLECTION, slug));
  await triggerPublicRevalidation();
}

/** The saved menu arrangement (with custom sections/links), or null when none has been saved yet. */
export async function fetchNavigationSettings(): Promise<NavigationSettings | null> {
  if (!isFirebaseConfigured) {
    const res = await fetch("/api/admin/local-navigation", { cache: "no-store" });
    if (!res.ok) return null;
    return cleanNavigation((await res.json()).navigation);
  }
  const snap = await getDoc(doc(requireDb(), ...NAVIGATION_DOC));
  return snap.exists() ? cleanNavigation(snap.data()) : null;
}

/** Saves the menu, custom sections and links (owners and editors) and refreshes the site. */
export async function saveNavigationSettings(nav: NavigationSettings): Promise<void> {
  const record = {
    main: nav.main,
    more: nav.more,
    hidden: nav.hidden,
    sections: cleanSections(nav.sections),
    links: cleanLinks(nav.links),
  };
  if (!isFirebaseConfigured) {
    const res = await fetch("/api/admin/local-navigation", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't save the menu.");
    return;
  }
  await setDoc(doc(requireDb(), ...NAVIGATION_DOC), {
    ...record,
    updatedAt: serverTimestamp(),
    updatedBy: (getFirebaseAuth()?.currentUser?.email ?? "").slice(0, 200),
  });
  await triggerPublicRevalidation();
}

// ---------------------------------------------------------------------------
// Photo galleries (Firestore galleries/{id}) — managed in Admin › Galleries.
// Same permissions as stories: writers save drafts, editors/owners publish
// and delete (enforced by firestore.rules).
// ---------------------------------------------------------------------------

const GALLERIES_COLLECTION = "galleries";

async function localGalleryCall<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error || "Request failed");
  return payload as T;
}

export async function fetchCmsGalleries(): Promise<Gallery[]> {
  if (!isFirebaseConfigured) {
    const { galleries } = await localGalleryCall<{ galleries: Gallery[] }>("/api/admin/local-galleries");
    return sortGalleriesNewest(galleries);
  }
  const snap = await getDocs(collection(requireDb(), GALLERIES_COLLECTION));
  return sortGalleriesNewest(snap.docs.map((d) => ({ ...(d.data() as Gallery), id: d.id })));
}

export async function fetchCmsGallery(id: string): Promise<Gallery | null> {
  if (!isFirebaseConfigured) return (await fetchCmsGalleries()).find((g) => g.id === id) ?? null;
  const snap = await getDoc(doc(requireDb(), GALLERIES_COLLECTION, id));
  return snap.exists() ? { ...(snap.data() as Gallery), id: snap.id } : null;
}

/** Creates (no id) or updates a gallery and refreshes the public site. */
export async function saveCmsGallery(input: GalleryInput, id?: string): Promise<Gallery> {
  const problem = galleryInputError(input);
  if (problem) throw new Error(problem);

  if (!isFirebaseConfigured) {
    const { gallery } = await localGalleryCall<{ gallery: Gallery }>(
      id ? `/api/admin/local-galleries/${encodeURIComponent(id)}` : "/api/admin/local-galleries",
      { method: id ? "PUT" : "POST", body: JSON.stringify(input) }
    );
    return gallery;
  }

  const db = requireDb();
  const all = await fetchCmsGalleries();
  const existing = id ? all.find((g) => g.id === id) : undefined;
  if (id && !existing) throw new Error("This gallery no longer exists.");
  if (all.some((g) => g.slug === input.slug && g.id !== id)) {
    throw new Error(`Another gallery already uses the address "${input.slug}".`);
  }
  const record = buildGalleryRecord(input, existing);
  await setDoc(doc(db, GALLERIES_COLLECTION, record.id), record);
  await triggerPublicRevalidation();
  return record;
}

export async function deleteCmsGallery(id: string): Promise<void> {
  if (!isFirebaseConfigured) {
    await localGalleryCall(`/api/admin/local-galleries/${encodeURIComponent(id)}`, { method: "DELETE" });
    return;
  }
  await deleteDoc(doc(requireDb(), GALLERIES_COLLECTION, id));
  await triggerPublicRevalidation();
}
