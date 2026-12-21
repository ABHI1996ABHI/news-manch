import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryBySlug, getGalleries, getGalleryBySlug } from "@/lib/news-service";
import { galleryPath } from "@/lib/galleries";
import { formatLongDateTime } from "@/lib/format";
import { siteConfig } from "@/config/site";
import { PUBLISHER_ID, absoluteUrl, breadcrumbJsonLd, jsonLdHtml } from "@/lib/seo";
import { CategoryBadge } from "@/components/CategoryBadge";
import { ShareButton } from "@/components/ShareButton";
import { GalleryViewer } from "@/components/gallery/GalleryViewer";
import { GalleryCard } from "@/components/gallery/GalleryCard";

interface GalleryPageProps {
  params: Promise<{ slug: string }>;
}

// The slug decides the whole page (gallery vs notFound); block instead of
// streaming so unknown galleries return a real 404.
export const instant = false;

const isHindi = (text: string) => /[ऀ-ॿ]/.test(text);

function summary(description: string, fallback: string) {
  const text = description.replace(/\s+/g, " ").trim() || fallback;
  return text.length > 160 ? `${text.slice(0, 157)}…` : text;
}

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const gallery = await getGalleryBySlug(decodeURIComponent(slug));
  if (!gallery) return { title: "Gallery Not Found", robots: { index: false } };
  const description = summary(gallery.description, `${gallery.photos.length} photos: ${gallery.title}`);
  const cover = gallery.photos[0];
  const image = cover.url.endsWith(".svg") ? undefined : cover.url;
  return {
    title: gallery.title,
    description,
    alternates: { canonical: galleryPath(gallery) },
    openGraph: {
      title: gallery.title,
      description,
      type: "article",
      url: galleryPath(gallery),
      publishedTime: gallery.publishedAt,
      modifiedTime: gallery.updatedAt,
      section: gallery.category,
      locale: isHindi(gallery.title) ? "hi_IN" : "en_IN",
      images: image ? [{ url: image, alt: cover.caption || gallery.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: gallery.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { slug } = await params;
  const gallery = await getGalleryBySlug(decodeURIComponent(slug));
  if (!gallery) notFound();

  const [all, section] = await Promise.all([
    getGalleries(),
    gallery.category ? getCategoryBySlug(gallery.category) : undefined,
  ]);
  const more = all.filter((g) => g.id !== gallery.id).slice(0, 4);
  const url = absoluteUrl(galleryPath(gallery));
  const description = summary(gallery.description, `${gallery.photos.length} photos: ${gallery.title}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageGallery",
        "@id": `${url}#gallery`,
        url,
        name: gallery.title,
        headline: gallery.title.slice(0, 110),
        description,
        inLanguage: isHindi(gallery.title) ? "hi-IN" : "en-IN",
        datePublished: gallery.publishedAt,
        dateModified: gallery.updatedAt || gallery.publishedAt,
        publisher: { "@id": PUBLISHER_ID },
        isAccessibleForFree: true,
        image: absoluteUrl(gallery.photos[0].url),
        associatedMedia: gallery.photos.map((p) => ({
          "@type": "ImageObject",
          contentUrl: absoluteUrl(p.url),
          caption: p.caption || undefined,
          creditText: p.credit || undefined,
        })),
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Photo Galleries", path: "/gallery" },
        { name: gallery.title, path: galleryPath(gallery) },
      ]),
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <article className="mx-auto max-w-4xl">
        <header className="border-b border-stone-300 pb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
            <Link href="/" className="hover:text-stone-900 hover:underline">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href="/gallery" className="font-semibold uppercase tracking-wider text-brand-600 hover:underline">
              Galleries
            </Link>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-xs bg-ink-950 px-2 py-1 text-[11px] font-bold uppercase leading-none tracking-wider text-white">
              Photo Gallery
            </span>
            {section && <CategoryBadge slug={section.slug} name={section.name} />}
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-ink-950 sm:text-4xl md:text-5xl">
            {gallery.title}
          </h1>
          {gallery.description && (
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-stone-700 sm:text-lg">{gallery.description}</p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-stone-500">
              <time dateTime={gallery.publishedAt}>{formatLongDateTime(gallery.publishedAt)}</time>
              <span className="mx-2">•</span>
              {gallery.photos.length} {gallery.photos.length === 1 ? "photo" : "photos"}
            </p>
            <ShareButton url={`${siteConfig.url}${galleryPath(gallery)}`} title={gallery.title} />
          </div>
        </header>

        <div className="pt-8">
          <GalleryViewer photos={gallery.photos} title={gallery.title} />
        </div>
      </article>

      {more.length > 0 && (
        <section aria-labelledby="more-galleries" className="mt-14 border-t-2 border-stone-900 pt-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="more-galleries" className="font-display text-2xl font-bold tracking-tight text-ink-950">
              More Photo Galleries
            </h2>
            <Link href="/gallery" className="text-sm font-semibold text-brand-700 hover:underline">
              All galleries <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {more.map((g) => (
              <GalleryCard key={g.id} gallery={g} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
