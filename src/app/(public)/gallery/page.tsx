import type { Metadata } from "next";
import Link from "next/link";
import { getGalleries } from "@/lib/news-service";
import { galleryPath } from "@/lib/galleries";
import { GalleryCard } from "@/components/gallery/GalleryCard";
import { siteConfig } from "@/config/site";
import { PUBLISHER_ID, absoluteUrl, breadcrumbJsonLd, jsonLdHtml } from "@/lib/seo";

const description = "Photo galleries from The Unfiltered Manch: events, launches, people and places, told in pictures.";

export const metadata: Metadata = {
  title: "Photo Galleries",
  description,
  alternates: { canonical: "/gallery" },
  openGraph: {
    title: `Photo Galleries | ${siteConfig.name}`,
    description,
    type: "website",
    url: "/gallery",
  },
};

export default async function GalleriesPage() {
  const galleries = await getGalleries();
  const pageUrl = absoluteUrl("/gallery");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": pageUrl,
        url: pageUrl,
        name: "Photo Galleries",
        description,
        publisher: { "@id": PUBLISHER_ID },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: galleries.slice(0, 30).map((g, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(galleryPath(g)),
          })),
        },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Photo Galleries", path: "/gallery" },
      ]),
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <div className="border-b-2 border-stone-900 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-900 hover:underline">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold uppercase tracking-wider text-brand-600">Galleries</span>
        </nav>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl md:text-5xl">
              Photo Galleries
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">{description}</p>
          </div>
          <span className="text-xs uppercase tracking-wider text-stone-500">
            {galleries.length} {galleries.length === 1 ? "Gallery" : "Galleries"}
          </span>
        </div>
      </div>

      {galleries.length === 0 ? (
        <section className="py-16 text-center">
          <p className="font-editorial text-2xl font-bold text-stone-900">Photo galleries are coming soon</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Our newsroom hasn&apos;t published a gallery yet. Check back shortly, or read the latest headlines.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xs bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-stone-700"
          >
            Back to Home
          </Link>
        </section>
      ) : (
        <section aria-labelledby="all-galleries" className="pt-8">
          <h2 id="all-galleries" className="sr-only">
            All photo galleries
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {galleries.map((gallery, i) => (
              <GalleryCard key={gallery.id} gallery={gallery} priority={i < 3} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
