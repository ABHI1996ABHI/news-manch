import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";
import { TimeAgo } from "@/components/TimeAgo";

export function LatestList({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <aside
      aria-labelledby="latest-heading"
      className="rounded-md border border-stone-200 bg-stone-50 p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3 border-b border-stone-300 pb-3">
        <h2 id="latest-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-ink-950">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4.5 w-4.5 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          Latest Top {articles.length}
        </h2>
        <span className="font-mono text-[11px] text-stone-500">Newest first</span>
      </div>

      <ol className="divide-y divide-stone-200">
        {articles.map((article, index) => (
          <li key={article.id} className="flex gap-3 py-3 last:pb-0">
            <span
              aria-hidden="true"
              className={`w-6 shrink-0 pt-0.5 font-mono text-xs ${index < 2 ? "text-brand-700" : "text-stone-500"}`}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[0.95rem] font-medium leading-snug text-ink-950">
                <Link href={`/article/${article.slug}`} className="hover:text-brand-700 hover:underline">
                  {article.title}
                </Link>
              </h3>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-stone-500">
                {categoryName(article.category)} · <TimeAgo iso={article.publishedAt} className="normal-case" />
              </p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
