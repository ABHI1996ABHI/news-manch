import {
  getArticlesByCategory,
  getCategories,
  getHeroStories,
  getLatestArticles,
  getTrendingArticles,
} from "@/lib/news-service";
import { HeroSection } from "@/components/HeroSection";
import { ArticleCard } from "@/components/ArticleCard";
import { TrendingSidebar } from "@/components/TrendingSidebar";
import { CategorySpotlights } from "@/components/CategorySpotlights";

export default async function HomePage() {
  const [{ leadStory, subHeroStories }, trendingArticles, categories] =
    await Promise.all([
      getHeroStories(),
      getTrendingArticles(5),
      getCategories(),
    ]);

  const heroIds = [leadStory.id, ...subHeroStories.map((story) => story.id)];
  const latestArticles = await getLatestArticles(heroIds, 6);

  const categorySections = await Promise.all(
    categories.map(async (category) => ({
      category,
      articles: await getArticlesByCategory(category.slug),
    }))
  );

  return (
    <div>
      {/* Hero Stories Grid */}
      <HeroSection leadStory={leadStory} subHeroStories={subHeroStories} />

      {/* Latest Dispatches + Most Read Sidebar */}
      <section aria-label="Latest dispatches" className="border-b border-stone-300 py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex items-baseline justify-between border-b-2 border-stone-900 pb-3">
              <h2 className="font-editorial text-2xl font-bold text-stone-950">
                Latest Dispatches
              </h2>
              <span className="text-xs uppercase tracking-wider text-stone-500">
                Updated Continuously
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {latestArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <TrendingSidebar articles={trendingArticles} />
          </div>
        </div>
      </section>

      {/* Section Spotlights */}
      <CategorySpotlights sections={categorySections} />
    </div>
  );
}
