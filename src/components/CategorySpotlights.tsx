import Link from "next/link";
import { Article, Category } from "@/types/news";
import { formatShortDate } from "@/lib/format";
import { SectionHeading } from "@/components/home/SectionHeading";

interface CategorySectionData {
  category: Category;
  articles: Article[];
}

interface CategorySpotlightsProps {
  sections: CategorySectionData[];
}

export function CategorySpotlights({ sections }: CategorySpotlightsProps) {
  // Only show sections that have stories; new categories appear once used.
  if (!sections.some((s) => s.articles.length > 0)) return null;
  return (
    <section aria-labelledby="sections-heading">
      <SectionHeading id="sections-heading" title="Explore Sections" size="lg" aside="All desks" />

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {sections.filter((s) => s.articles.length > 0).map(({ category, articles }) => (
          <div
            key={category.slug}
            className="flex flex-col rounded-md border border-stone-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <Link
                href={`/category/${category.slug}`}
                className="font-display text-lg font-semibold text-ink-950 hover:text-brand-700 transition-colors"
              >
                {category.name}
              </Link>
              <Link
                href={`/category/${category.slug}`}
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                View All →
              </Link>
            </div>

            <div className="mt-4 flex-1 divide-y divide-stone-100">
              {articles.slice(0, 2).map((article, idx) => (
                <article
                  key={article.id}
                  className={idx === 0 ? "pb-3.5" : "pt-3.5"}
                >
                  <h3 className="font-display text-[0.95rem] font-medium leading-snug text-ink-950">
                    <Link
                      href={`/article/${article.slug}`}
                      className="hover:text-brand-700 transition-colors"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-stone-500">
                    <span>{article.author.name}</span>
                    <span>·</span>
                    <time dateTime={article.publishedAt}>
                      {formatShortDate(article.publishedAt)}
                    </time>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
