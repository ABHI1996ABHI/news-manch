import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";
import { TimeAgo } from "@/components/TimeAgo";
import { StoryThumb } from "@/components/home/StoryThumb";

export function LatestList({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <aside aria-labelledby="latest-heading" className="rounded-md border border-stone-200 bg-white shadow-xs">
      <div className="flex items-center justify-between gap-3 rounded-t-md bg-ink-900 px-5 py-3">
        <h2 id="latest-heading" className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4.5 w-4.5 text-brand-400" fill="currentColor">
            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          Latest News
        </h2>
        <span className="text-[11px] font-medium uppercase tracking-wider text-stone-300">Newest first</span>
      </div>

      <ol className="divide-y divide-stone-200 px-5">
        {articles.map((article) => (
          <li key={article.id} className="flex gap-3 py-3.5">
            <StoryThumb article={article} size="sm" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                {categoryName(article.category)}
                <span className="font-normal normal-case tracking-normal text-stone-500">
                  {" · "}
                  <TimeAgo iso={article.publishedAt} />
                </span>
              </p>
              <h3 className="mt-1 line-clamp-3 font-display text-[0.95rem] font-semibold leading-snug text-ink-950">
                <Link href={`/article/${article.slug}`} className="hover:text-brand-700">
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
