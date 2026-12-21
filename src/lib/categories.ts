import { CATEGORIES } from "@/data/mock-news";

const NAMES = new Map<string, string>(CATEGORIES.map((c) => [c.slug, c.name]));

/**
 * Display name for a section ("politics" → "Political News"). Pass the
 * name loaded with the story (article.sectionName) so custom sections added
 * on the admin Navigation page show their own name.
 */
export function categoryName(slug: string, loadedName?: string): string {
  return loadedName || NAMES.get(slug) || slug;
}
