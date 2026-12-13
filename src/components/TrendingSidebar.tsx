import Link from "next/link";
import { Article } from "@/types/news";

interface TrendingSidebarProps {
  articles: Article[];
}

export function TrendingSidebar({ articles }: TrendingSidebarProps) {
  return (
    <aside
      aria-label="Most read stories"
      className="rounded-xs border border-stone-200 bg-white p-6"
    >
      <div className="flex items-center justify-between border-b-2 border-stone-900 pb-3">
        <h2 className="text-xs font-bold uppercase tracking-widest text-stone-950">
          Most Read Today
        </h2>
        <span className="text-[11px] font-mono uppercase text-brand-600">
          Trending
        </span>
      </div>

      <ol className="mt-4 divide-y divide-stone-200">
        {articles.map((article, index) => (
          <li
            key={article.id}
            className={`flex items-start gap-4 ${
              index === 0 ? "pb-4" : index === articles.length - 1 ? "pt-4" : "py-4"
            }`}
          >
            <span className="font-editorial text-2xl font-bold leading-none text-stone-300 select-none">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/category/${article.category}`}
                className="text-[10px] font-bold uppercase tracking-wider text-brand-600 hover:underline"
              >
                {article.category}
              </Link>
              <h3 className="mt-0.5 font-editorial text-base font-bold leading-snug text-stone-900">
                <Link
                  href={`/article/${article.slug}`}
                  className="hover:text-stone-600 transition-colors"
                >
                  {article.title}
                </Link>
              </h3>
              <p className="mt-1 text-xs text-stone-500">
                {article.readingTimeMinutes} min read
              </p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
