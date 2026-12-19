import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getArticlesByCategory,
  getCategories,
  getCategoryBySlug,
} from "@/lib/news-service";
import { formatShortDate } from "@/lib/format";
import { ArticleCard } from "@/components/ArticleCard";
import { siteConfig } from "@/config/site";
import { PUBLISHER_ID, absoluteUrl, breadcrumbJsonLd, jsonLdHtml } from "@/lib/seo";

/** "Business" -> "Business News"; "Political News" stays as is. */
const sectionTitle = (name: string) => (/\bnews$/i.test(name) ? name : `${name} News`);

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

// The slug decides the whole page (category vs notFound), so this route
// blocks on navigation instead of streaming. Streaming would also risk a
// 200 status for unknown slugs. See next/dist/docs/messages/instant-shell-url-data.md
export const instant = false;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: "Section Not Found" };
  }

  const title = sectionTitle(category.name);
  return {
    title,
    description: category.description,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description: category.description,
      type: "website",
      url: `/category/${category.slug}`,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const articles = await getArticlesByCategory(category.slug);
  const [featuredArticle, ...otherArticles] = articles;
  const sectionUrl = absoluteUrl(`/category/${category.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": sectionUrl,
        url: sectionUrl,
        name: sectionTitle(category.name),
        description: category.description,
        publisher: { "@id": PUBLISHER_ID },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: articles.slice(0, 20).map((article, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(`/article/${article.slug}`),
          })),
        },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: category.name, path: `/category/${category.slug}` },
      ]),
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      {/* Category Header */}
      <div className="border-b-2 border-stone-900 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-900 hover:underline">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold uppercase tracking-wider text-brand-600">
            {category.name}
          </span>
        </nav>

        <div className="mt-3 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-ink-950">
              {category.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-stone-600 leading-relaxed">
              {category.description}
            </p>
          </div>
          <span className="text-xs uppercase tracking-wider text-stone-500">
            {articles.length} {articles.length === 1 ? "Story" : "Stories"}
          </span>
        </div>
      </div>

      {articles.length === 0 && (
        <section className="py-16 text-center">
          <p className="font-editorial text-2xl font-bold text-stone-900">
            {category.name} stories are coming soon
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Our newsroom hasn&apos;t published in this section yet. Check back
            shortly, or explore the latest headlines.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xs bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-stone-700"
          >
            Back to Home
          </Link>
        </section>
      )}

      {/* Category Lead Feature */}
      {featuredArticle && (
        <section aria-label={`Featured ${category.name} story`} className="py-8 border-b border-stone-300">
          <article className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <Link
              href={`/article/${featuredArticle.slug}`}
              className="group lg:col-span-7 relative aspect-16/9 w-full overflow-hidden rounded-xs border border-stone-200 bg-stone-900"
            >
              <Image
                src={featuredArticle.imageUrl}
                alt={featuredArticle.imageCaption}
                fill
                priority
                unoptimized={featuredArticle.imageUrl.endsWith(".svg")}
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </Link>

            <div className="lg:col-span-5">
              <span className="inline-block rounded-xs border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-600 bg-brand-50 border-brand-200">
                Section Lead
              </span>

              <h2 className="mt-3 font-editorial text-2xl sm:text-3xl font-bold leading-tight text-stone-950">
                <Link
                  href={`/article/${featuredArticle.slug}`}
                  className="hover:text-stone-700 transition-colors"
                >
                  {featuredArticle.title}
                </Link>
              </h2>

              <p className="mt-3 text-base leading-relaxed text-stone-600">
                {featuredArticle.subtitle}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span className="font-semibold text-stone-800">
                  By {featuredArticle.author.name}
                </span>
                <span>•</span>
                <time dateTime={featuredArticle.publishedAt}>
                  {formatShortDate(featuredArticle.publishedAt)}
                </time>
                <span>•</span>
                <span>{featuredArticle.readingTimeMinutes} min read</span>
              </div>
            </div>
          </article>
        </section>
      )}

      {/* Remaining Category Articles */}
      {otherArticles.length > 0 && (
        <section aria-label={`More in ${category.name}`} className="pt-8">
          <h2 className="font-editorial text-xl font-bold text-stone-950 mb-6">
            More in {category.name}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                showCategory={false}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
