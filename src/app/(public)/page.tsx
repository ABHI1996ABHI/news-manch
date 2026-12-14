import {
  getArticlesByCategory,
  getCategories,
  getHomepage,
} from "@/lib/news-service";
import { formatTimeUTC } from "@/lib/format";
import { ArticleCard } from "@/components/ArticleCard";
import { CategorySpotlights } from "@/components/CategorySpotlights";
import { SectionHeading } from "@/components/home/SectionHeading";
import { LatestList } from "@/components/home/LatestList";
import { DigestList } from "@/components/home/DigestList";
import { OpinionBox } from "@/components/home/OpinionBox";

export default async function HomePage() {
  const [home, categories] = await Promise.all([getHomepage(), getCategories()]);
  const { leads, latest, focus, digest, opinion, updatedAt } = home;

  const categorySections = await Promise.all(
    categories
      .filter((category) => category.slug !== "opinion")
      .map(async (category) => ({
        category,
        articles: await getArticlesByCategory(category.slug),
      }))
  );

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Top stories + latest list */}
      <section aria-labelledby="top-heading" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SectionHeading
            id="top-heading"
            title="Top Stories"
            aside={updatedAt ? `Updated ${formatTimeUTC(updatedAt)}` : undefined}
          />
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {leads.slice(0, 2).map((article, index) => (
              <ArticleCard key={article.id} article={article} size="lead" priority={index === 0} />
            ))}
            {leads[2] && (
              <div className="sm:col-span-2">
                <ArticleCard article={leads[2]} size="wide" />
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-4">
          <LatestList articles={latest} />
        </div>
      </section>

      {/* In focus */}
      {focus.length > 0 && (
        <section aria-labelledby="focus-heading">
          <SectionHeading id="focus-heading" title="In Focus" size="lg" />
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {focus.map((article) => (
              <ArticleCard key={article.id} article={article} showAuthor={false} />
            ))}
          </div>
        </section>
      )}

      {/* News digest + opinion */}
      {(digest.length > 0 || opinion.length > 0) && (
        <section aria-label="News digest and opinion" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {digest.length > 0 && (
            <div className={opinion.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
              <SectionHeading id="digest-heading" title="News Digest" />
              <DigestList articles={digest} />
            </div>
          )}
          {opinion.length > 0 && (
            <div className={digest.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
              <OpinionBox articles={opinion} />
            </div>
          )}
        </section>
      )}

      {/* Every desk */}
      <CategorySpotlights sections={categorySections} />
    </div>
  );
}
