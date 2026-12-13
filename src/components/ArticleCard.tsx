import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { formatShortDate } from "@/lib/format";
import { authorPath } from "@/lib/authors";

interface ArticleCardProps {
  article: Article;
  showCategory?: boolean;
}

export function ArticleCard({
  article,
  showCategory = true,
}: ArticleCardProps) {
  return (
    <article className="group flex flex-col rounded-xs border border-stone-200 bg-white overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/article/${article.slug}`}
        className="relative aspect-16/9 w-full overflow-hidden bg-stone-900"
      >
        <Image
          src={article.imageUrl}
          alt={article.imageCaption}
          fill
          unoptimized={article.imageUrl.endsWith(".svg")}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {showCategory && (
          <div className="mb-2">
            <Link
              href={`/category/${article.category}`}
              className="text-[11px] font-bold uppercase tracking-wider text-brand-600 hover:underline"
            >
              {article.category}
            </Link>
          </div>
        )}

        <h3 className="font-editorial text-lg sm:text-xl font-bold leading-snug text-stone-950">
          <Link
            href={`/article/${article.slug}`}
            className="hover:text-stone-700 transition-colors"
          >
            {article.title}
          </Link>
        </h3>

        <p className="mt-2 flex-1 line-clamp-3 text-sm leading-relaxed text-stone-600">
          {article.excerpt}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs text-stone-500">
          <Link
            href={authorPath(article.author)}
            className="font-medium text-stone-700 hover:text-brand-700 hover:underline"
          >
            {article.author.name}
          </Link>
          <div className="flex items-center gap-2">
            <time dateTime={article.publishedAt}>
              {formatShortDate(article.publishedAt)}
            </time>
            <span>·</span>
            <span>{article.readingTimeMinutes}m</span>
          </div>
        </div>
      </div>
    </article>
  );
}
