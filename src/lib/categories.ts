import { CATEGORIES } from "@/data/mock-news";

const NAMES = new Map<string, string>(CATEGORIES.map((c) => [c.slug, c.name]));

/** Display name for a category slug ("politics" → "Political News"). */
export function categoryName(slug: string): string {
  return NAMES.get(slug) ?? slug;
}
