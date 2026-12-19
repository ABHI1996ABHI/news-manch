import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { authorPath } from "@/lib/authors";
import { CategoryBadge } from "@/components/CategoryBadge";
import { TimeAgo } from "@/components/TimeAgo";

/** The homepage's main story: full-width photo with the headline over it. */
export function LeadStory({ article, priority = true }: { article: Article; priority?: boolean }) {
  return (
    <article className="group relative isolate h-full overflow-hidden rounded-md bg-ink-950 shadow-md">
      <div className="relative aspect-4/5 w-full sm:aspect-16/10 lg:aspect-16/9">
        <Image
          src={article.imageUrl}
          alt=""
          fill
          priority={priority}
          unoptimized={article.imageUrl.endsWith(".svg")}
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        {/* Readable text over any photo. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/70 to-transparent sm:via-ink-950/50"
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 lg:p-8">
        <CategoryBadge slug={article.category} className="relative z-10" />
        <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-[2.35rem] lg:leading-[1.15]">
          {/* The whole card is clickable via this link's ::after. */}
          <Link
            href={`/article/${article.slug}`}
            className="after:absolute after:inset-0 after:content-[''] hover:underline decoration-brand-400 decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-4px] focus-visible:after:outline-brand-400"
          >
            {article.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-2 max-w-3xl font-serif text-base leading-relaxed text-stone-200 sm:text-lg">
          {article.excerpt}
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300">
          <Link
            href={authorPath(article.author)}
            className="relative z-10 font-semibold text-white hover:underline"
          >
            By {article.author.name}
          </Link>
          <span aria-hidden="true">·</span>
          <TimeAgo iso={article.publishedAt} />
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} min read</span>
        </p>
      </div>
    </article>
  );
}
