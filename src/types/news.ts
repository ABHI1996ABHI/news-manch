export type CategorySlug =
  | "entertainment"
  | "travel"
  | "fashion"
  | "business"
  | "lifestyle"
  | "politics"
  | "auto"
  | "podcast"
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
}

export interface Author {
  id: string;
  name: string;
  role: string;
  avatarInitials: string;
  bio: string;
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
  authorName: string;
  authorRole: string;
  authorBio?: string;
  status: ArticleStatus;
  /** ISO time to publish at; empty = now (or keep existing). */
  publishAt?: string;
  seoTitle?: string;
  seoDescription?: string;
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
  label: string;
  headline: string;
  articleSlug: string;
  publishedAt: string;
}
