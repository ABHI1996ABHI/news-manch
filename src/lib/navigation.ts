import type { Category, NavigationSettings } from "@/types/news";

/** Firestore location of the menu arrangement. */
export const NAVIGATION_DOC = ["settings", "navigation"] as const;

export type MenuPlacement = "main" | "more" | "hidden";

/** The arrangement the site uses when none has been saved. */
export function defaultNavigation(all: Category[]): NavigationSettings {
  return {
    main: all.filter((c) => !c.inMoreMenu).map((c) => c.slug),
    more: all.filter((c) => c.inMoreMenu).map((c) => c.slug),
    hidden: [],
  };
}

/**
 * Orders the sections and sets inMoreMenu / hiddenFromMenu from the saved
 * arrangement. Unknown slugs are ignored; sections missing from it (added
 * to the code later) keep their default placement, after the saved ones.
 */
export function applyNavigation(all: Category[], nav: NavigationSettings | null): Category[] {
  if (!nav) return all;
  const bySlug = new Map<string, Category>(all.map((c) => [c.slug, c]));
  const seen = new Set<string>();
  const out: Category[] = [];
  const place = (slugs: unknown, placement: MenuPlacement) => {
    if (!Array.isArray(slugs)) return;
    for (const slug of slugs) {
      const category = typeof slug === "string" ? bySlug.get(slug) : undefined;
      if (!category || seen.has(category.slug)) continue;
      seen.add(category.slug);
      out.push({ ...category, inMoreMenu: placement === "more", hiddenFromMenu: placement === "hidden" });
    }
  };
  place(nav.main, "main");
  place(nav.more, "more");
  place(nav.hidden, "hidden");
  for (const category of all) if (!seen.has(category.slug)) out.push(category);
  return out;
}

/** Keeps only the three slug lists (drops timestamps and anything else). */
export function cleanNavigation(data: unknown): NavigationSettings | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const list = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return { main: list(d.main), more: list(d.more), hidden: list(d.hidden) };
}

/** Sections shown in menus (navigation bar, mobile menu, footer). */
export function menuCategories(categories: Category[]): Category[] {
  return categories.filter((c) => !c.hiddenFromMenu);
}
