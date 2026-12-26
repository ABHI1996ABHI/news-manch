import { Suspense } from "react";
import { getBreakingNews, getMenu } from "@/lib/news-service";
import { BreakingNewsTicker } from "@/components/BreakingNewsTicker";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NavigationLoader } from "@/components/NavigationLoader";
import { CopyGuard } from "@/components/CopyGuard";

/** Header, menu, ticker and footer around a public page. */
export async function SiteChrome({ children }: { children: React.ReactNode }) {
  // Menu = sections plus custom links (admin Navigation page).
  const [categories, breakingNews] = await Promise.all([getMenu(), getBreakingNews()]);
  return (
    <div className="copy-guard contents">
      <CopyGuard />
      <Suspense fallback={null}>
        <NavigationLoader />
      </Suspense>
      <Header categories={categories} />
      <BreakingNewsTicker items={breakingNews} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer categories={categories} />
    </div>
  );
}
