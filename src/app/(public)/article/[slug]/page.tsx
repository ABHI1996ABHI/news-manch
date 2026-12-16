import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllArticles,
  getArticleBySlug,
  getCategoryBySlug,
  getRelatedArticles,
} from "@/lib/news-service";
import { formatLongDateTime } from "@/lib/format";
import { sanitizeArticleHtml } from "@/lib/sanitize-html";
import { ShareButton } from "@/components/ShareButton";
import { EmbedResizer } from "@/components/EmbedResizer";
import { ArticleCard } from "@/components/ArticleCard";
import { authorPath } from "@/lib/authors";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { siteConfig } from "@/config/site";

// sanitize-html parses inline styles with postcss, which calls Math.random();
// a cached function may do that while the page is prerendered.
async function cleanArticleHtml(html: string): Promise<string> {
  "use cache";
  return sanitizeArticleHtml(html);
}

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

// The slug decides the whole page (article vs notFound), so this route
// blocks on navigation instead of streaming. Streaming would also risk a
// 200 status for unknown slugs. See next/dist/docs/messages/instant-shell-url-data.md
export const instant = false;

export async function generateStaticParams() {
  const articles = await getAllArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    return { title: "Article Not Found" };
  }

  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;
  const keywords = article.seoKeywords?.length ? article.seoKeywords : article.tags;
  return {
    title,
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: { canonical: `/article/${article.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: [article.author.name],
      section: article.category,
      tags: article.tags,
      images: article.imageUrl ? [{ url: article.imageUrl, alt: article.imageCaption }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: article.imageUrl ? [article.imageUrl] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const [category, relatedArticles] = await Promise.all([
    getCategoryBySlug(article.category),
    getRelatedArticles(article, 3),
  ]);

  const sanitizedHtml = article.contentHtml
    ? await cleanArticleHtml(article.contentHtml)
    : null;

  const storyUrl = `${siteConfig.url}/article/${article.slug}`;
  const hashtags = article.hashtags ?? [];
  const keywords = [...(article.seoKeywords ?? []), ...article.tags];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: (article.seoTitle || article.title).slice(0, 110),
    description: article.seoDescription || article.excerpt,
    image: article.imageUrl ? [new URL(article.imageUrl, siteConfig.url).toString()] : undefined,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    mainEntityOfPage: storyUrl,
    articleSection: category?.name,
    keywords: keywords.length ? [...new Set(keywords)].join(", ") : undefined,
    author: [
      {
        "@type": "Person",
        name: article.author.name,
        url: `${siteConfig.url}${authorPath(article.author)}`,
      },
    ],
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: `${siteConfig.url}/brand/the-unfiltered-manch-logo.webp` },
    },
  };

  return (
    <article className="mx-auto max-w-4xl">
      <script
        type="application/ld+json"
        // JSON-LD; "<" escaped so story text can't close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href="/" className="hover:text-stone-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link
          href={`/category/${article.category}`}
          className="font-semibold uppercase tracking-wider text-brand-600 hover:underline"
        >
          {category?.name ?? article.category}
        </Link>
      </nav>

      {/* Article Header */}
      <header className="mt-4 border-b border-stone-300 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-ink-950">
          {article.title}
        </h1>

        <p className="mt-4 text-lg sm:text-xl leading-relaxed text-stone-600">
          {article.subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3">
            <AuthorAvatar name={article.author.name} photoUrl={article.author.photoUrl} />
            <div>
              <p className="text-sm font-bold text-stone-900">
                <Link href={authorPath(article.author)} rel="author" className="hover:text-brand-700 hover:underline">
                  {article.author.name}
                </Link>
              </p>
              <p className="text-xs text-stone-500">
                <time dateTime={article.publishedAt}>
                  {formatLongDateTime(article.publishedAt)}
                </time>{" "}
                · {article.readingTimeMinutes} min read
              </p>
            </div>
          </div>

          <ShareButton url={storyUrl} title={article.title} hashtags={hashtags} />
        </div>
      </header>

      {/* Hero Visual */}
      <figure className="my-8">
        <div className="relative aspect-16/9 w-full overflow-hidden rounded-xs border border-stone-200 bg-stone-900">
          <Image
            src={article.imageUrl}
            alt={article.imageCaption}
            fill
            priority
            unoptimized={article.imageUrl.endsWith(".svg")}
            sizes="(max-width: 896px) 100vw, 896px"
            className="object-cover"
          />
        </div>
        <figcaption className="mt-2.5 text-xs leading-relaxed text-stone-500">
          {article.imageCaption}
        </figcaption>
      </figure>

      {/* Story Body */}
      <div className="mx-auto max-w-2xl">
        {sanitizedHtml ? (
          <>
            <EmbedResizer />
            <div
              className="editorial-prose"
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />
          </>
        ) : (
          <div className="space-y-6 text-base sm:text-lg leading-relaxed text-stone-800">
            {article.content.map((paragraph, index) => (
              <div key={index} className="space-y-6">
                <p
                  className={
                    index === 0
                      ? "first-letter:float-left first-letter:mr-3 first-letter:font-editorial first-letter:text-5xl first-letter:font-bold first-letter:leading-none first-letter:text-stone-950"
                      : undefined
                  }
                >
                  {paragraph}
                </p>

                {index === 1 && article.pullQuote && (
                  <blockquote className="my-8 border-l-4 border-brand-500 bg-white px-6 py-5 font-editorial text-xl sm:text-2xl italic leading-snug text-stone-900 shadow-2xs">
                    “{article.pullQuote}”
                  </blockquote>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Topic Tags */}
        {article.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-6">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 mr-1">
              Topics:
            </span>
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-xs border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Hashtags */}
        {hashtags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {hashtags.map((tag) => (
              <a
                key={tag}
                href={`https://x.com/hashtag/${encodeURIComponent(tag)}`}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                #{tag}
              </a>
            ))}
          </div>
        )}

        {/* Author Bio Box */}
        <div className="mt-8 flex gap-4 rounded-xs border border-stone-200 bg-white p-5">
          <AuthorAvatar name={article.author.name} photoUrl={article.author.photoUrl} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
              About the Author
            </p>
            <p className="mt-1 text-base font-bold text-stone-900">
              <Link href={authorPath(article.author)} rel="author" className="hover:text-brand-700 hover:underline">
                {article.author.name}
              </Link>
              {article.author.role && (
                <span className="font-normal text-stone-500"> — {article.author.role}</span>
              )}
            </p>
            {article.author.bio && (
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-stone-600">
                {article.author.bio}
              </p>
            )}
            <Link
              href={authorPath(article.author)}
              className="mt-3 inline-block text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
            >
              More from {article.author.name} →
            </Link>
          </div>
        </div>
      </div>

      {/* Related Stories */}
      {relatedArticles.length > 0 && (
        <section
          aria-label="Related stories"
          className="mt-14 border-t-2 border-stone-900 pt-8"
        >
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-editorial text-2xl font-bold text-stone-950">
              Related Coverage
            </h2>
            <Link
              href={`/category/${article.category}`}
              className="text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
            >
              More in {category?.name ?? article.category} →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {relatedArticles.map((related) => (
              <ArticleCard key={related.id} article={related} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
