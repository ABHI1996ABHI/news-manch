import { getBreakingNews, getCategories } from "@/lib/news-service";
import { BreakingNewsTicker } from "@/components/BreakingNewsTicker";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NavigationLoader } from "@/components/NavigationLoader";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { PUBLISHER_ID, WEBSITE_ID, jsonLdHtml, publisherJsonLd } from "@/lib/seo";

// Who publishes the site: shared by every public page, referenced by id
// from each story's NewsArticle markup.
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    publisherJsonLd(),
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: siteConfig.name,
      url: siteConfig.url,
      inLanguage: ["en-IN", "hi-IN"],
      publisher: { "@id": PUBLISHER_ID },
    },
  ],
};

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd) }} />
      <Suspense fallback={null}>
        <NavigationLoader />
      </Suspense>
      <Header categories={categories} />
      <BreakingNewsTicker items={breakingNews} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer categories={categories} />
    </>
  );
}
