export type CategorySlug =
  | "world"
  | "technology"
  | "business"
  | "politics"
  | "science"
  | "culture"
  | "sports";

export type ArticleStatus = "published" | "draft";

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  accentClass: string;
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
  updatedAt?: string;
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
