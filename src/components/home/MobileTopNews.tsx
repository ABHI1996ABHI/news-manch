import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { categoryName } from "@/lib/categories";
import { formatIstDateTime } from "@/lib/format";

const cardClass =
  "group relative block rounded-md border border-stone-200 bg-white p-3.5 shadow-xs active:bg-stone-50";

const linkClass =
  "after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-[-3px] focus-visible:after:outline-brand-500";

/** Desk name (brand red) and the India-time publish date. */
function StoryMeta({ article }: { article: Article }) {
  return (
    <>
      <p className="mt-2 text-sm font-semibold text-brand-700">{categoryName(article.category, article.sectionName)}</p>
      <p className="mt-1 text-xs text-stone-500">
        Published on <time dateTime={article.publishedAt}>{formatIstDateTime(article.publishedAt)}</time>
      </p>
    </>
  );
}

/** First story: big headline, desk, date, then a full-width photo. */
export function MobileLeadStory({ article }: { article: Article }) {
  return (
    <article className={cardClass}>
      <h3 className="font-display text-[1.4rem] font-bold leading-snug text-ink-950">
        <Link href={`/article/${article.slug}`} className={linkClass}>
          {article.title}
        </Link>
      </h3>
      <StoryMeta article={article} />
      <div className="relative mt-3 aspect-16/9 overflow-hidden rounded-sm bg-stone-200">
        <Image
          src={article.imageUrl}
          alt=""
          fill
          unoptimized={article.imageUrl.endsWith(".svg")}
          // The biggest thing on a phone's first screen: load it first.
          // (Same picture as the desktop lead, so desktops don't fetch extra.)
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 768px) 100vw, 1px"
          className="object-cover"
        />
      </div>
    </article>
  );
}

/** List story: headline on the left, small photo on the right. */
export function MobileListStory({ article, headingLevel = "h3" }: { article: Article; headingLevel?: "h3" | "h4" }) {
  const Heading = headingLevel;
  return (
    <article className={cardClass}>
      <div className="flex items-start gap-3">
        <Heading className="line-clamp-4 min-w-0 flex-1 font-display text-[1.05rem] font-bold leading-snug text-ink-950">
          <Link href={`/article/${article.slug}`} className={linkClass}>
            {article.title}
          </Link>
        </Heading>
        <div className="relative aspect-4/3 w-28 shrink-0 overflow-hidden rounded-sm bg-stone-200">
          <Image
            src={article.imageUrl}
            alt=""
            fill
            unoptimized={article.imageUrl.endsWith(".svg")}
            sizes="112px"
            className="object-cover"
          />
        </div>
      </div>
      <StoryMeta article={article} />
    </article>
  );
}

/** Centred section title with a thin rule on each side. */
export function MobileSectionTitle({ id, title }: { id: string; title: string }) {
  return (
    <h2
      id={id}
      className="flex items-center gap-3 font-display text-lg font-bold uppercase tracking-[0.12em] text-ink-950 before:h-px before:flex-1 before:bg-brand-500/60 before:content-[''] after:h-px after:flex-1 after:bg-brand-500/60 after:content-['']"
    >
      {title}
    </h2>
  );
}

/**
 * Phone home page top: one lead story and a list of cards, replacing the
 * carousel, the card grid and the Latest News box (shown on md and up).
 */
export function MobileTopNews({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  const [lead, ...rest] = articles;
  return (
    <section aria-labelledby="top-news-heading" className="md:hidden">
      <MobileSectionTitle id="top-news-heading" title="Top News" />
      <div className="mt-4 space-y-3">
        <MobileLeadStory article={lead} />
        {rest.map((article) => (
          <MobileListStory key={article.id} article={article} />
        ))}
      </div>
    </section>
  );
}
