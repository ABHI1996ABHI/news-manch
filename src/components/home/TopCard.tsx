import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";

/**
 * Home page top-section card: photo on top, desk name, headline.
 * "lead" = the two big Featured cards (also show the story's summary);
 * "small" = the six cards under them.
 */
export function TopCard({
  article,
  size = "small",
  priority = false,
}: {
  article: Article;
  size?: "lead" | "small";
  priority?: boolean;
}) {
  const lead = size === "lead";
  const summary = lead ? (article.excerpt || article.seoDescription || "").trim() : "";
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-md border border-stone-200 bg-white shadow-xs transition-shadow duration-200 hover:shadow-md">
      <div className={`relative w-full shrink-0 overflow-hidden bg-stone-200 ${lead ? "aspect-3/2" : "aspect-2/1"}`}>
        <Image
          src={article.imageUrl}
          alt=""
          fill
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          unoptimized={article.imageUrl.endsWith(".svg")}
          sizes={lead ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 22vw"}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>
      <div className={lead ? "flex flex-1 flex-col p-5 sm:p-6" : "p-4"}>
        <p className={`font-semibold uppercase tracking-wider text-brand-700 ${lead ? "text-xs" : "text-[11px]"}`}>
          {categoryName(article.category, article.sectionName)}
        </p>
        <h3
          className={`mt-1.5 font-display font-bold leading-snug text-ink-950 ${
            lead ? "line-clamp-3 text-xl sm:text-2xl lg:leading-tight" : "line-clamp-2 text-base"
          }`}
        >
          {/* The whole card is clickable via this link's ::after. */}
          <Link
            href={`/article/${article.slug}`}
            className="after:absolute after:inset-0 after:content-[''] hover:text-brand-700 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-3px] focus-visible:after:outline-brand-500"
          >
            {article.title}
          </Link>
        </h3>
        {summary && (
          <p className="mt-2.5 line-clamp-3 font-serif text-[0.95rem] leading-relaxed text-stone-600">{summary}</p>
        )}
      </div>
    </article>
  );
}
