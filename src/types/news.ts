export type CategorySlug =
  | "entertainment"
  | "travel"
  | "fashion"
  | "business"
  | "lifestyle"
  | "politics"
  | "auto"
  | "podcast"
  | "opinion"
  | "world"
  | "technology"
  | "science"
  | "culture"
  | "sports";

export type ArticleStatus = "published" | "draft";

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  accentClass: string;
  /** Shown under "More" instead of the main navigation bar. */
  inMoreMenu?: boolean;
  /** Left out of the menus (the section page still works). */
  hiddenFromMenu?: boolean;
}

/**
 * Menu arrangement set on the admin Navigation page (settings/navigation).
 * Each list is in display order; a section in none of them keeps its
 * default place (appended at the end).
 */
export interface NavigationSettings {
  main: string[];
  more: string[];
  hidden: string[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface Author {
  /** Author profile slug (authors/{id}); used in /author/{id}. */
  id: string;
  name: string;
  role: string;
  avatarInitials: string;
  bio: string;
  photoUrl?: string;
}

export type SocialNetwork = "x" | "instagram" | "facebook" | "linkedin" | "youtube" | "website";

/** A writer managed in Admin › Authors (Firestore authors/{slug}). */
export interface AuthorProfile {
  slug: string;
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
  social?: Partial<Record<SocialNetwork, string>>;
  createdAt?: string;
  updatedAt?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  /** Structured paragraphs (also used as fallback when contentHtml is absent) */
  content: string[];
  /** Rich-text HTML produced by the Admin CMS WYSIWYG editor */
  contentHtml?: string;
  pullQuote?: string;
  category: CategorySlug;
  author: Author;
  status?: ArticleStatus;
  publishedAt: string;
  /** Epoch ms when the story goes public (future = scheduled). */
  publishAtMs?: number;
  updatedAt?: string;
  /** Optional search/social overrides (fallback: title / excerpt). */
  seoTitle?: string;
  seoDescription?: string;
  /** Search keywords (meta keywords + structured data). */
  seoKeywords?: string[];
  /** Social hashtags, stored without "#". */
  hashtags?: string[];
  readingTimeMinutes: number;
  imageUrl: string;
  imageCaption: string;
  tags: string[];
  isFeaturedHero?: boolean;
  isSubHero?: boolean;
  isBreaking?: boolean;
  isTrending?: boolean;
}

export interface ArticleInput {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  contentHtml: string;
  pullQuote?: string;
  category: CategorySlug;
  /** Managed author slug; empty = custom one-off byline. */
  authorId?: string;
  authorName: string;
  authorRole: string;
  authorBio?: string;
  authorPhotoUrl?: string;
  status: ArticleStatus;
  /** ISO time to publish at; empty = now (or keep existing). */
  publishAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  hashtags?: string[];
  readingTimeMinutes?: number;
  imageUrl: string;
  imageCaption: string;
  tags: string[];
  isFeaturedHero: boolean;
  isSubHero: boolean;
  isBreaking: boolean;
  isTrending: boolean;
}

export interface BreakingNewsItem {
  id: string;
  /** False when these are just the newest headlines (nothing marked Breaking). */
  breaking: boolean;
  label: string;
  headline: string;
  articleSlug: string;
  publishedAt: string;
}

/** One picture in a photo gallery. */
export interface GalleryPhoto {
  url: string;
  caption: string;
  /** Photographer / source, e.g. "Photo: PTI". */
  credit?: string;
}

/**
 * A photo gallery or catalogue (Firestore galleries/{id}), managed in
 * Admin › Galleries and shown at /gallery/{slug}. The first photo is the cover.
 */
export interface Gallery {
  id: string;
  slug: string;
  title: string;
  description: string;
  /** Optional section it belongs to. */
  category?: CategorySlug;
  photos: GalleryPhoto[];
  status: ArticleStatus;
  publishedAt: string;
  /** Epoch ms when it went public (rules hide it before then). */
  publishAtMs: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryInput {
  slug: string;
  title: string;
  description: string;
  category?: CategorySlug | "";
  photos: GalleryPhoto[];
  status: ArticleStatus;
}
