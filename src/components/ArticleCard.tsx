import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { authorPath } from "@/lib/authors";
import { CategoryBadge } from "@/components/CategoryBadge";
import { categoryName } from "@/lib/categories";
import { formatIstDateTime } from "@/lib/format";

interface ArticleCardProps {
  article: Article;
  showCategory?: boolean;
  /**
   * "lead": large headline + byline.
   * "wide": image beside the text from the sm breakpoint up.
   * "compact": photo + headline only (the row under the lead story).
   */
  size?: "lead" | "wide" | "default" | "compact";
  /** Hide the byline (compact "In Focus" cards). */
  showAuthor?: boolean;
  priority?: boolean;
}

export function ArticleCard({
  article,
  showCategory = true,
  size = "default",
  showAuthor = true,
  priority = false,
}: ArticleCardProps) {
  const lead = size === "lead" || size === "wide";
  const wide = size === "wide";
  const compact = size === "compact";
  // Phones (below md): default cards become list rows — headline left,
  // small photo right, desk and date under it. md and up are unchanged.
  const row = size === "default";
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white shadow-xs transition-shadow duration-200 hover:shadow-md ${
        wide ? "sm:flex-row" : ""
      } ${row ? "max-md:relative max-md:flex-row-reverse max-md:items-start max-md:gap-3 max-md:p-3.5" : ""}`}
    >
      <div
        className={`relative aspect-16/9 w-full shrink-0 overflow-hidden bg-stone-100 ${
          wide ? "sm:aspect-auto sm:min-h-56 sm:w-1/2" : ""
        } ${row ? "max-md:aspect-4/3 max-md:w-28 max-md:rounded-sm" : ""}`}
      >
        <Link href={`/article/${article.slug}`} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Image
            src={article.imageUrl}
            alt=""
            fill
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            unoptimized={article.imageUrl.endsWith(".svg")}
            sizes={lead ? "(max-width: 1024px) 100vw, 33vw" : "(max-width: 767px) 112px, (max-width: 1200px) 50vw, 33vw"}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </Link>
        {showCategory && (
          <CategoryBadge
            slug={article.category}
            name={article.sectionName}
            className={`absolute left-3 top-3 shadow-sm ${row ? "max-md:hidden" : ""}`}
          />
        )}
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${lead ? "p-5 sm:p-6" : compact ? "p-4" : "p-5 max-md:p-0"}`}>
        <h3
          className={`font-display font-bold leading-snug text-ink-950 ${
            lead ? "text-xl sm:text-2xl" : compact ? "line-clamp-3 text-base" : "text-lg max-md:line-clamp-4 max-md:text-[1.05rem]"
          }`}
        >
          <Link
            href={`/article/${article.slug}`}
            className={`transition-colors hover:text-brand-700 ${
              row
                ? "max-md:after:absolute max-md:after:inset-0 max-md:after:rounded-md max-md:after:content-['']"
                : ""
            }`}
          >
            {article.title}
          </Link>
        </h3>

        {!compact && (
          <p
            className={`mt-2 flex-1 font-serif leading-relaxed text-stone-600 ${
              lead ? "line-clamp-3 text-[0.95rem]" : "line-clamp-2 text-sm max-md:hidden"
            }`}
          >
            {article.excerpt}
          </p>
        )}

        {row && (
          <div className="mt-2 md:hidden">
            {showCategory && <p className="text-sm font-semibold text-brand-700">{categoryName(article.category, article.sectionName)}</p>}
            <p className="mt-1 text-xs text-stone-500">
              <time dateTime={article.publishedAt}>{formatIstDateTime(article.publishedAt)}</time>
            </p>
          </div>
        )}

        <div
          className={`mt-auto flex items-center gap-3 pt-3 text-xs ${
            showAuthor && !compact ? "justify-between" : ""
          } ${row ? "max-md:hidden" : ""}`}
        >
          {showAuthor && !compact && (
            <Link
              href={authorPath(article.author)}
              className="truncate font-semibold text-stone-800 hover:text-brand-700 hover:underline"
            >
              By {article.author.name}
            </Link>
          )}
          <span className="shrink-0 text-stone-500">{article.readingTimeMinutes} min read</span>
        </div>
      </div>
    </article>
  );
}
