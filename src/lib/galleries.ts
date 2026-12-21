import { SECTION_SLUG_PATTERN } from "@/lib/navigation";
import type { CategorySlug, Gallery, GalleryInput, GalleryPhoto } from "@/types/news";

/**
 * Photo galleries: limits and the one place that turns editor input into a
 * stored record (used by Firestore saves and the local preview store).
 * Keep the limits in sync with isValidGallery() in firestore.rules.
 */
export const GALLERY_LIMITS = {
  title: 300,
  slug: 200,
  description: 5000,
  photos: 100,
  caption: 500,
  credit: 120,
};

/** Lowercase letters, digits and hyphens (English, so links stay readable). */
export const GALLERY_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Uploaded/https images and site paths only (no javascript:, data:, //host). */
export function isSafeImageUrl(url: unknown): url is string {
  return typeof url === "string" && url.length <= 2048 && /^(https:\/\/|\/[^/])/.test(url);
}

export function galleryPath(gallery: Pick<Gallery, "slug">): string {
  return `/gallery/${gallery.slug}`;
}

export function cleanPhotos(photos: unknown): GalleryPhoto[] {
  if (!Array.isArray(photos)) return [];
  const out: GalleryPhoto[] = [];
  for (const p of photos) {
    if (!p || typeof p !== "object") continue;
    const { url, caption, credit } = p as Record<string, unknown>;
    if (!isSafeImageUrl(url)) continue;
    const photo: GalleryPhoto = {
      url,
      caption: typeof caption === "string" ? caption.trim().slice(0, GALLERY_LIMITS.caption) : "",
    };
    if (typeof credit === "string" && credit.trim()) photo.credit = credit.trim().slice(0, GALLERY_LIMITS.credit);
    out.push(photo);
    if (out.length === GALLERY_LIMITS.photos) break;
  }
  return out;
}

/** Problems that stop a save, in plain words (empty = OK). */
export function galleryInputError(input: GalleryInput): string | null {
  if (!input.title.trim()) return "Please give the gallery a title.";
  if (!GALLERY_SLUG_PATTERN.test(input.slug)) {
    return "Please set the web address using English letters, numbers and hyphens (e.g. diwali-2026-photos). Hindi titles need this typed in.";
  }
  if (input.status === "published" && cleanPhotos(input.photos).length === 0) {
    return "Add at least one photo before publishing.";
  }
  return null;
}

/**
 * Builds the stored record. Publishing for the first time stamps the
 * publish time (now); re-saving a live gallery keeps its original date.
 */
export function buildGalleryRecord(input: GalleryInput, existing?: Gallery): Gallery {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const wasLive = existing?.status === "published";
  const publishAtMs = input.status === "published" && !wasLive ? now : existing?.publishAtMs ?? now;
  const record: Gallery = {
    id: existing?.id ?? `gal-${now}`,
    slug: input.slug,
    title: input.title.trim().slice(0, GALLERY_LIMITS.title),
    description: input.description.trim().slice(0, GALLERY_LIMITS.description),
    photos: cleanPhotos(input.photos),
    status: input.status,
    publishAtMs,
    publishedAt: new Date(publishAtMs).toISOString(),
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  // Built-in or custom section; the rules check it exists.
  if (input.category && SECTION_SLUG_PATTERN.test(input.category)) record.category = input.category as CategorySlug;
  return record;
}

export function galleryToInput(gallery: Gallery): GalleryInput {
  return {
    slug: gallery.slug,
    title: gallery.title,
    description: gallery.description,
    category: gallery.category ?? "",
    photos: gallery.photos,
    status: gallery.status,
  };
}

export function isLiveGallery(gallery: Gallery, now = Date.now()): boolean {
  return gallery.status === "published" && typeof gallery.publishAtMs === "number" && gallery.publishAtMs <= now;
}

export function sortGalleriesNewest(list: Gallery[]): Gallery[] {
  return [...list].sort((a, b) => (b.publishAtMs ?? 0) - (a.publishAtMs ?? 0) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}
