import Link from "next/link";
import { Article } from "@/types/news";
import { CategoryBadge } from "@/components/CategoryBadge";
import { TimeAgo } from "@/components/TimeAgo";
import { StoryThumb } from "@/components/home/StoryThumb";

export function DigestList({ articles }: { articles: Article[] }) {
  return (
    <ul className="divide-y divide-stone-300">
      {articles.map((article) => (
        <li key={article.id} className="flex gap-4 py-5 first:pt-5 sm:gap-5">
          <StoryThumb article={article} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2.5 text-xs">
              <CategoryBadge slug={article.category} name={article.sectionName} />
              <TimeAgo iso={article.publishedAt} className="text-stone-500" />
            </p>
            <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink-950 sm:text-xl">
              <Link href={`/article/${article.slug}`} className="hover:text-brand-700">
                {article.title}
              </Link>
            </h3>
            <p className="mt-1.5 line-clamp-2 hidden font-serif text-[0.95rem] leading-relaxed text-stone-600 sm:block">
              {article.excerpt}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
