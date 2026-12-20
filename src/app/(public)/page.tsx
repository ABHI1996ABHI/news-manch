import type { Metadata } from "next";
import {
  getArticlesByCategory,
  getCategories,
  getHomepage,
} from "@/lib/news-service";
import { ArticleCard } from "@/components/ArticleCard";
import { CategorySpotlights } from "@/components/CategorySpotlights";
import { SectionHeading } from "@/components/home/SectionHeading";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { TopCard } from "@/components/home/TopCard";
import { LatestList } from "@/components/home/LatestList";
import { DigestList } from "@/components/home/DigestList";
import { OpinionBox } from "@/components/home/OpinionBox";
import { VideoRow } from "@/components/home/VideoRow";
import { MobileTopNews } from "@/components/home/MobileTopNews";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [home, categories] = await Promise.all([getHomepage(), getCategories()]);
  const { featured, secondary, latest, videos, focus, digest, opinion } = home;

  const categorySections = await Promise.all(
    categories
      .filter((category) => category.slug !== "opinion")
      .map(async (category) => ({
        category,
        articles: await getArticlesByCategory(category.slug),
      }))
  );

  // Phones: one list of the top stories (each once), newest picks first.
  const seen = new Set<string>();
  const topNews = [...featured, ...secondary, ...latest].filter((article) => {
    if (seen.has(article.id)) return false;
    seen.add(article.id);
    return true;
  });

  return (
    <div className="space-y-10 sm:space-y-16">
      <MobileTopNews articles={topNews} />

      {/* Two Featured stories (rotating) + six cards under them, latest list beside */}
      <section aria-label="Top stories" className="hidden grid-cols-1 gap-8 md:grid lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <FeaturedCarousel articles={featured} />
          {secondary.length > 0 && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {secondary.map((article) => (
                <TopCard key={article.id} article={article} />
              ))}
            </div>
          )}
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

      <VideoRow articles={videos} />

      {/* News digest + opinion */}
      {(digest.length > 0 || opinion.length > 0) && (
        <section aria-label="News digest and opinion" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {digest.length > 0 && (
            <div className={opinion.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
              <SectionHeading id="digest-heading" title="News Digest" size="lg" />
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
