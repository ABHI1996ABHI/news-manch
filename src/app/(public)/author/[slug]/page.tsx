import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { PUBLISHER_ID, absoluteUrl, jsonLdHtml } from "@/lib/seo";
import { SOCIAL_NETWORKS } from "@/lib/authors";
import { getAuthorPage } from "@/lib/news-service";
import { ArticleCard } from "@/components/ArticleCard";
import { AuthorAvatar } from "@/components/AuthorAvatar";

interface AuthorPageProps {
  params: Promise<{ slug: string }>;
}

// The slug decides the whole page (author vs notFound); block instead of
// streaming so unknown authors return a real 404.
export const instant = false;

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getAuthorPage(decodeURIComponent(slug));
  if (!data) return { title: "Author Not Found", robots: { index: false } };
  const { author } = data;
  const description =
    author.bio.slice(0, 160) || `${author.name}${author.role ? `, ${author.role}` : ""} at ${siteConfig.name}.`;
  return {
    title: author.name,
    description,
    alternates: { canonical: `/author/${encodeURIComponent(author.slug)}` },
    openGraph: {
      type: "profile",
      title: `${author.name} | ${siteConfig.name}`,
      description,
      images: author.photoUrl ? [{ url: author.photoUrl, alt: author.name }] : undefined,
    },
  };
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params;
  const data = await getAuthorPage(decodeURIComponent(slug));
  if (!data) notFound();
  const { author, articles } = data;

  const links = SOCIAL_NETWORKS.map((n) => ({ ...n, url: author.social?.[n.key] })).filter(
    (n): n is typeof n & { url: string } => typeof n.url === "string" && n.url.startsWith("https://")
  );

  const profileUrl = absoluteUrl(`/author/${encodeURIComponent(author.slug)}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: profileUrl,
    mainEntity: {
      "@type": "Person",
      "@id": `${profileUrl}#person`,
      name: author.name,
      jobTitle: author.role || undefined,
      description: author.bio || undefined,
      image: author.photoUrl || undefined,
      url: profileUrl,
      sameAs: links.length ? links.map((l) => l.url) : undefined,
      worksFor: { "@id": PUBLISHER_ID },
    },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        // JSON-LD; "<" escaped so profile text can't close the script tag.
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href="/" className="hover:text-stone-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="font-semibold uppercase tracking-wider text-brand-600">Authors</span>
      </nav>

      <header className="mt-4 flex flex-col items-start gap-6 border-b-2 border-stone-900 pb-8 sm:flex-row sm:items-center">
        <AuthorAvatar name={author.name} photoUrl={author.photoUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl md:text-5xl">
            {author.name}
          </h1>
          {author.role && (
            <p className="mt-2 text-sm font-semibold uppercase tracking-wider text-brand-600">{author.role}</p>
          )}
          {author.bio && (
            <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-relaxed text-stone-700 sm:text-lg">
              {author.bio}
            </p>
          )}
          {links.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${author.name} elsewhere`}>
              {links.map((l) => (
                <li key={l.key}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="me noopener noreferrer nofollow"
                    className="inline-flex items-center rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-brand-500 hover:text-brand-700"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <section aria-labelledby="author-stories" className="pt-8">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 id="author-stories" className="font-editorial text-2xl font-bold text-stone-950">
            Stories by {author.name}
          </h2>
          <span className="text-xs uppercase tracking-wider text-stone-500">
            {articles.length} {articles.length === 1 ? "Story" : "Stories"}
          </span>
        </div>
        {articles.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-stone-600">
            No published stories yet. Check back soon.
          </p>
        )}
      </section>
    </div>
  );
}
