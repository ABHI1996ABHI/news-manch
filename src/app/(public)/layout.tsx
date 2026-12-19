import { getBreakingNews, getCategories } from "@/lib/news-service";
import { BreakingNewsTicker } from "@/components/BreakingNewsTicker";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default async function PublicNewspaperLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, breakingNews] = await Promise.all([
    getCategories(),
    getBreakingNews(),
  ]);

  return (
    <>
      <Header categories={categories} />
      <BreakingNewsTicker items={breakingNews} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer categories={categories} />
    </>
  );
}
