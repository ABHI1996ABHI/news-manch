import { SiteChrome } from "@/components/SiteChrome";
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
  return (
    <>
      {/* Story photos come from Firebase Storage: open the connection early. */}
      <link rel="preconnect" href="https://firebasestorage.googleapis.com" />
      <link rel="dns-prefetch" href="https://firebasestorage.googleapis.com" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd) }} />
      <SiteChrome>{children}</SiteChrome>
    </>
  );
}
