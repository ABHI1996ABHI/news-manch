import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";
import { TimeAgo } from "@/components/TimeAgo";

export function DigestList({ articles }: { articles: Article[] }) {
  return (
    <ul className="divide-y divide-stone-300">
      {articles.map((article) => (
        <li key={article.id} className="py-5 first:pt-4">
          <p className="flex items-center gap-2 text-[11px]">
            <Link
              href={`/category/${article.category}`}
              className="font-semibold uppercase tracking-wider text-brand-700 hover:underline"
            >
              {categoryName(article.category)}
            </Link>
            <TimeAgo iso={article.publishedAt} className="font-mono text-stone-500" />
          </p>
          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink-950 sm:text-xl">
            <Link href={`/article/${article.slug}`} className="hover:text-brand-700">
              {article.title}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 font-serif text-[0.95rem] leading-relaxed text-stone-600">
            {article.excerpt}
          </p>
        </li>
      ))}
    </ul>
  );
}
