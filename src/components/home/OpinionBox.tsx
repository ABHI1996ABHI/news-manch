import Link from "next/link";
import { Article } from "@/types/news";

export function OpinionBox({ articles }: { articles: Article[] }) {
  return (
    <aside
      aria-labelledby="opinion-heading"
      className="rounded-md border border-stone-200 bg-stone-50 p-5 sm:p-6"
    >
      <div className="flex items-end justify-between gap-3 border-b border-stone-300 pb-3">
        <h2 id="opinion-heading" className="font-display text-xl font-semibold text-ink-950">
          Opinion &amp; Analysis
        </h2>
        <Link href="/category/opinion" className="text-xs font-semibold text-brand-700 hover:underline">
          All opinion →
        </Link>
      </div>
      <ul className="divide-y divide-stone-200">
        {articles.map((article) => (
          <li key={article.id} className="py-4 last:pb-0">
            <p className="text-xs text-brand-700">
              <span className="font-semibold">{article.author.name}</span>
              {article.author.role && <span> · {article.author.role}</span>}
            </p>
            <h3 className="mt-1 font-display text-lg font-medium leading-snug text-ink-950">
              <Link href={`/article/${article.slug}`} className="hover:text-brand-700 hover:underline">
                {article.title}
              </Link>
            </h3>
          </li>
        ))}
      </ul>
    </aside>
  );
}
