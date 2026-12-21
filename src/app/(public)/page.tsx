import type { Metadata } from "next";
import {
  getArticlesByCategory,
  getCategories,
  getGalleries,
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
import { GalleryStrip } from "@/components/home/GalleryStrip";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [home, categories, galleries] = await Promise.all([getHomepage(), getCategories(), getGalleries(4)]);
  const { featured, secondary, latest, videos, focus, digest, opinion } = home;
  const hasOpinion = opinion.length > 0;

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
          {/* Opinion takes the side column when there is any; Latest News
              then moves down beside the News Digest. */}
          {hasOpinion ? (
            <LatestList
              articles={opinion}
              title="Opinion"
              headingId="opinion-side-heading"
              label="author"
              moreHref="/category/opinion"
              moreLabel="All opinion"
            />
          ) : (
            <LatestList articles={latest} />
          )}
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

      <GalleryStrip galleries={galleries} />

      {/* News digest + (when Opinion is in the top column) Latest News.
          Phones don't show the top columns, so they get the Opinion box here
          instead; their Latest stories are already in "Top News". */}
      {(digest.length > 0 || hasOpinion) && (
        <section aria-label="News digest and more" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {digest.length > 0 && (
            <div className={hasOpinion ? "lg:col-span-7" : "lg:col-span-12"}>
              <SectionHeading id="digest-heading" title="News Digest" size="lg" />
              <DigestList articles={digest} />
            </div>
          )}
          {hasOpinion && (
            <div className={digest.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
              <div className="md:hidden">
                <OpinionBox articles={opinion.slice(0, 3)} />
              </div>
              <div className="hidden md:block">
                <LatestList articles={latest} />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Every desk */}
      <CategorySpotlights sections={categorySections} />
    </div>
  );
}
