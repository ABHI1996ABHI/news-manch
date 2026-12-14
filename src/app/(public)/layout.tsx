import {
  getAllArticles,
  getBreakingNews,
  getCategories,
} from "@/lib/news-service";
import { formatLongDate } from "@/lib/format";
import { BreakingNewsTicker } from "@/components/BreakingNewsTicker";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default async function PublicNewspaperLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, breakingNews, allArticles] = await Promise.all([
    getCategories(),
    getBreakingNews(),
    getAllArticles(),
  ]);

  const latestEditionDate = allArticles[0]
    ? formatLongDate(allArticles[0].publishedAt)
    : "Latest Edition";

  return (
    <>
      <BreakingNewsTicker items={breakingNews} />
      <Header
        categories={categories}
        latestEditionDate={latestEditionDate}
      />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer categories={categories} />
    </>
  );
}
