import { CATEGORIES } from "@/data/mock-news";
import type { Category, CustomSection, MenuLink, NavigationSettings } from "@/types/news";

/** Firestore location of the menu arrangement. */
export const NAVIGATION_DOC = ["settings", "navigation"] as const;

export type MenuPlacement = "main" | "more" | "hidden";

/**
 * Limits for custom sections and links. Keep in sync with the
 * settings/navigation rule in firestore.rules.
 */
export const NAV_LIMITS = {
  sections: 30,
  links: 20,
  /** All items across the three lists. */
  items: 64,
  name: 40,
  description: 300,
  url: 500,
  slug: 60,
};

/** Menu link ids start with this, so they never clash with a section address. */
export const LINK_PREFIX = "link-";

export const SECTION_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const BUILT_IN = new Set<string>(CATEGORIES.map((c) => c.slug));

export function isBuiltInSection(slug: string): boolean {
  return BUILT_IN.has(slug);
}

/** A web address a new section may use (format only; check it's free separately). */
export function isValidSectionSlug(slug: string): boolean {
  return (
    slug.length <= NAV_LIMITS.slug &&
    SECTION_SLUG_PATTERN.test(slug) &&
    !slug.startsWith(LINK_PREFIX) &&
    !BUILT_IN.has(slug)
  );
}

/**
 * A menu link may go to a page on this site ("/gallery", not "//host") or
 * to another website over https. Nothing else (no javascript:, data:, http:).
 */
export function cleanMenuUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (!u || u.length > NAV_LIMITS.url || /\s/.test(u)) return null;
  if (/^\/(?![/\\])/.test(u)) return u;
  if (/^https:\/\/[^/\\@\s]+\.[^/\\@\s]+(\/.*)?$/i.test(u)) {
    try {
      return new URL(u).protocol === "https:" ? u : null;
    } catch {
      return null;
    }
  }
  return null;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Valid custom sections only (whatever is stored). */
export function cleanSections(value: unknown): Record<string, CustomSection> {
  const out: Record<string, CustomSection> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [slug, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= NAV_LIMITS.sections) break;
    if (!isValidSectionSlug(slug) || !raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const name = text(r.name, NAV_LIMITS.name);
    if (!name) continue;
    out[slug] = { name, description: text(r.description, NAV_LIMITS.description) };
  }
  return out;
}

/** Valid custom links only (whatever is stored). */
export function cleanLinks(value: unknown): Record<string, MenuLink> {
  const out: Record<string, MenuLink> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= NAV_LIMITS.links) break;
    if (!/^link-[a-z0-9-]{1,40}$/.test(id) || !raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const label = text(r.label, NAV_LIMITS.name);
    const url = cleanMenuUrl(r.url);
    if (!label || !url) continue;
    out[id] = { label, url };
  }
  return out;
}

/** Built-in sections followed by the custom ones (section pages, editors, homepage). */
export function allSections(nav: NavigationSettings | null): Category[] {
  const custom: Category[] = Object.entries(nav?.sections ?? {}).map(([slug, s]) => ({
    slug,
    name: s.name,
    description: s.description,
    accentClass: "",
    custom: true,
  }));
  return [...CATEGORIES, ...custom];
}

/** Custom links as menu items. */
export function linkItems(nav: NavigationSettings | null): Category[] {
  return Object.entries(nav?.links ?? {}).map(([id, l]) => ({
    slug: id,
    name: l.label,
    description: "",
    accentClass: "",
    custom: true,
    href: l.url,
    external: l.url.startsWith("https://"),
  }));
}

/** Where a menu item goes. */
export function itemHref(item: Category): string {
  return item.href ?? `/category/${item.slug}`;
}

/** Extra link attributes for items that leave the site. */
export function externalProps(item: Category): { target?: string; rel?: string } {
  return item.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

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

/** Keeps the three lists plus valid custom sections and links (drops anything else). */
export function cleanNavigation(data: unknown): NavigationSettings | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const list = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return {
    main: list(d.main),
    more: list(d.more),
    hidden: list(d.hidden),
    sections: cleanSections(d.sections),
    links: cleanLinks(d.links),
  };
}

/** Sections and links shown in menus (navigation bar, mobile menu, footer). */
export function menuCategories(categories: Category[]): Category[] {
  return categories.filter((c) => !c.hiddenFromMenu);
}
