import Image from "next/image";
import Link from "next/link";
import { Article, Category } from "@/types/news";
import { formatShortDate } from "@/lib/format";
import { deskColor } from "@/components/CategoryBadge";
import { SectionHeading } from "@/components/home/SectionHeading";

interface CategorySectionData {
  category: Category;
  articles: Article[];
}

interface CategorySpotlightsProps {
  sections: CategorySectionData[];
}

/** How many desks get a full photo block; the rest are quick links. */
const FEATURED_DESKS = 6;

export function CategorySpotlights({ sections }: CategorySpotlightsProps) {
  // Busiest desks first; empty ones appear once they have stories.
  const withStories = sections
    .filter((s) => s.articles.length > 0)
    .sort((a, b) => b.articles.length - a.articles.length);
  if (withStories.length === 0) return null;
  const featured = withStories.slice(0, FEATURED_DESKS);
  const others = withStories.slice(FEATURED_DESKS);

  return (
    <section aria-labelledby="sections-heading">
      <SectionHeading id="sections-heading" title="Explore Sections" size="lg" />

      <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {featured.map(({ category, articles }) => {
          const [top, ...rest] = articles;
          const href = `/category/${category.slug}`;
          return (
            <div key={category.slug} className="flex flex-col">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-display text-xl font-bold text-ink-950">
                  <span aria-hidden="true" className={`h-3 w-3 rounded-xs ${deskColor(category.slug)}`} />
                  <Link href={href} className="hover:text-brand-700">
                    {category.name}
                  </Link>
                </h3>
                <Link href={href} className="text-xs font-semibold text-brand-700 hover:underline">
                  View all <span aria-hidden="true">→</span>
                  <span className="sr-only"> {category.name} stories</span>
                </Link>
              </div>

              <article className="group mt-3">
                <Link
                  href={`/article/${top.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="relative block aspect-16/9 overflow-hidden rounded-sm bg-stone-200"
                >
                  <Image
                    src={top.imageUrl}
                    alt=""
                    fill
                    unoptimized={top.imageUrl.endsWith(".svg")}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </Link>
                <h4 className="mt-3 font-display text-lg font-bold leading-snug text-ink-950">
                  <Link href={`/article/${top.slug}`} className="hover:text-brand-700">
                    {top.title}
                  </Link>
                </h4>
                <p className="mt-1 text-xs text-stone-500">
                  {top.author.name} · <time dateTime={top.publishedAt}>{formatShortDate(top.publishedAt)}</time>
                </p>
              </article>

              {rest.length > 0 && (
                <ul className="mt-3 divide-y divide-stone-200 border-t border-stone-200">
                  {rest.slice(0, 3).map((article) => (
                    <li key={article.id} className="py-2.5">
                      <h4 className="line-clamp-2 font-display text-[0.95rem] font-semibold leading-snug text-ink-900">
                        <Link href={`/article/${article.slug}`} className="hover:text-brand-700">
                          {article.title}
                        </Link>
                      </h4>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {others.length > 0 && (
        <nav aria-label="More sections" className="mt-10 flex flex-wrap items-center gap-2 border-t border-stone-300 pt-6">
          <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-stone-500">More sections</span>
          {others.map(({ category, articles }) => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              className="group inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-ink-900 transition-colors hover:border-ink-900 hover:bg-ink-900 hover:text-white"
            >
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${deskColor(category.slug)}`} />
              {category.name}
              <span className="text-xs text-stone-500 group-hover:text-stone-300">{articles.length}</span>
            </Link>
          ))}
        </nav>
      )}
    </section>
  );
}
