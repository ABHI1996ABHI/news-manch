import { Article, ArticleInput } from "@/types/news";

/**
 * Publish-time helpers shared by the CMS (client) and the local preview store.
 *
 * `publishAtMs` (epoch ms) is the source of truth for *when* an article goes
 * live. Firestore rules only let the public read an article once
 * `status == "published"` AND `publishAtMs <= request.time`, so a scheduled
 * story cannot leak early even through the raw Firestore API.
 */

/** Epoch ms when the article becomes public (falls back to publishedAt). */
export function publishTimeMs(article: Pick<Article, "publishAtMs" | "publishedAt">): number {
  if (typeof article.publishAtMs === "number") return article.publishAtMs;
  const parsed = Date.parse(article.publishedAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** Published, but its publish time is still in the future. */
export function isScheduled(article: Article, now = Date.now()): boolean {
  return (article.status ?? "published") === "published" && publishTimeMs(article) > now;
}

/** True when readers can see the article right now. */
export function isLive(article: Article, now = Date.now()): boolean {
  return (article.status ?? "published") === "published" && publishTimeMs(article) <= now;
}

export type DisplayStatus = "live" | "scheduled" | "draft";

export function displayStatus(article: Article, now = Date.now()): DisplayStatus {
  if ((article.status ?? "published") !== "published") return "draft";
  return isScheduled(article, now) ? "scheduled" : "live";
}

/**
 * Decides the publish time for a save:
 * - an explicit `publishAt` from the editor wins (future = scheduled);
 * - publishing a draft for the first time uses "now";
 * - otherwise keep the existing time (or "now" for new articles).
 */
export function resolvePublishTime(
  input: Pick<ArticleInput, "publishAt" | "status">,
  existing?: Article
): { publishedAt: string; publishAtMs: number } {
  const now = Date.now();
  let ms: number | null = null;

  if (input.publishAt) {
    const parsed = Date.parse(input.publishAt);
    if (!Number.isNaN(parsed)) ms = parsed;
  }
  if (ms === null) {
    const wasDraft = existing && (existing.status ?? "published") === "draft";
    ms = existing && !(wasDraft && input.status === "published")
      ? publishTimeMs(existing)
      : now;
  }
  return { publishedAt: new Date(ms).toISOString(), publishAtMs: ms };
}

/** `YYYY-MM-DDTHH:mm` in India time, for <input type="datetime-local">. */
export function toLocalInputValue(ms: number): string {
  // India time (UTC+5:30), whatever the editor's computer is set to.
  const d = new Date(ms + 330 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** Reads a datetime-local value ("2026-12-20T20:19") as India time. */
export function fromLocalInputValue(value: string): number {
  return value ? Date.parse(`${value}:00+05:30`) : NaN;
}

/** Most stories the home page carousel rotates through. */
export const MAX_FEATURED = 4;

/**
 * Ids that must lose the Featured flag when `id` becomes featured, so at
 * most MAX_FEATURED stay featured: the oldest (by publish time) drop off.
 */
export function featuredToClear(
  all: Pick<Article, "id" | "isFeaturedHero" | "publishAtMs" | "publishedAt">[],
  id: string
): string[] {
  return all
    .filter((item) => item.id !== id && item.isFeaturedHero)
    .sort((a, b) => publishTimeMs(b) - publishTimeMs(a))
    .slice(MAX_FEATURED - 1)
    .map((item) => item.id);
}
