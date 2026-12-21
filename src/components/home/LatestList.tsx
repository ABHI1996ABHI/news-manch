import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";

/**
 * Home page side list: photo, a small label and the headline.
 * "Latest News" labels each story with its desk; "Opinion" with the writer.
 */
export function LatestList({
  articles,
  title = "Latest News",
  headingId = "latest-heading",
  label = "category",
  moreHref,
  moreLabel,
}: {
  articles: Article[];
  title?: string;
  headingId?: string;
  label?: "category" | "author";
  /** Optional "see all" link in the header. */
  moreHref?: string;
  moreLabel?: string;
}) {
  if (articles.length === 0) return null;
  return (
    <aside
      aria-labelledby={headingId}
      className="overflow-hidden rounded-md border border-stone-200 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between gap-3 bg-ink-900 px-5 py-3.5">
        <h2 id={headingId} className="text-base font-bold text-white">
          {title}
        </h2>
        {moreHref && moreLabel && (
          <Link href={moreHref} className="shrink-0 text-xs font-semibold text-brand-300 hover:text-white hover:underline">
            {moreLabel} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <ol className="divide-y divide-stone-200">
        {articles.map((article) => (
          <li
            key={article.id}
            className="relative flex gap-3.5 px-5 py-4 transition-colors hover:bg-stone-50"
          >
            <div className="relative h-16 w-22 shrink-0 overflow-hidden rounded-sm bg-stone-200">
              <Image
                src={article.imageUrl}
                alt=""
                fill
                unoptimized={article.imageUrl.endsWith(".svg")}
                sizes="88px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                {label === "author" ? article.author.name : categoryName(article.category, article.sectionName)}
              </p>
              <h3 className="mt-1 line-clamp-2 font-display text-[0.95rem] font-bold leading-snug text-ink-950">
                <Link
                  href={`/article/${article.slug}`}
                  className="after:absolute after:inset-0 after:content-[''] hover:text-brand-700 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-3px] focus-visible:after:outline-brand-500"
                >
                  {article.title}
                </Link>
              </h3>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
