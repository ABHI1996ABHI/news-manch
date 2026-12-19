import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";

/** "Latest News" sidebar: photo, desk name and headline, newest first. */
export function LatestList({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <aside
      aria-labelledby="latest-heading"
      className="overflow-hidden rounded-md border border-stone-200 bg-white shadow-xs"
    >
      <h2
        id="latest-heading"
        className="bg-ink-900 px-5 py-3.5 text-base font-bold text-white"
      >
        Latest News
      </h2>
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                {categoryName(article.category)}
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
