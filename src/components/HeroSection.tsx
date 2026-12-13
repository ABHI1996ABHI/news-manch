import Image from "next/image";
import Link from "next/link";
import { authorPath } from "@/lib/authors";
import { Article } from "@/types/news";
import { formatShortDate } from "@/lib/format";

interface HeroSectionProps {
  leadStory: Article;
  subHeroStories: Article[];
}

export function HeroSection({ leadStory, subHeroStories }: HeroSectionProps) {
  return (
    <section aria-label="Top stories" className="border-b-2 border-stone-900 pb-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Primary Lead Hero Story */}
        <article className="lg:col-span-7 lg:border-r lg:border-stone-300 lg:pr-8">
          <Link
            href={`/article/${leadStory.slug}`}
            className="group block overflow-hidden rounded-xs border border-stone-200 bg-stone-900"
          >
            <div className="relative aspect-16/9 w-full overflow-hidden">
              <Image
                src={leadStory.imageUrl}
                alt={leadStory.imageCaption}
                fill
                priority
                unoptimized={leadStory.imageUrl.endsWith(".svg")}
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </div>
          </Link>

          <div className="mt-4">
            <div className="flex items-center gap-2.5 text-xs">
              <Link
                href={`/category/${leadStory.category}`}
                className="font-bold uppercase tracking-wider text-brand-600 hover:underline"
              >
                {leadStory.category}
              </Link>
              <span className="text-stone-300">•</span>
              <span className="font-medium text-stone-500">Lead Report</span>
            </div>

            <h1 className="mt-2 font-editorial text-2xl sm:text-3xl md:text-4xl font-bold leading-tight text-stone-950">
              <Link
                href={`/article/${leadStory.slug}`}
                className="hover:text-stone-700 transition-colors"
              >
                {leadStory.title}
              </Link>
            </h1>

            <p className="mt-3 text-base sm:text-lg leading-relaxed text-stone-700">
              {leadStory.subtitle}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
              <span className="font-semibold text-stone-800">
                By{" "}
                <Link href={authorPath(leadStory.author)} className="hover:text-brand-700 hover:underline">
                  {leadStory.author.name}
                </Link>
              </span>
              <span>•</span>
              <time dateTime={leadStory.publishedAt}>
                {formatShortDate(leadStory.publishedAt)}
              </time>
              <span>•</span>
              <span>{leadStory.readingTimeMinutes} min read</span>
            </div>
          </div>
        </article>

        {/* Secondary Sub-Hero Stack */}
        <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-stone-200">
          {subHeroStories.map((story, index) => (
            <article
              key={story.id}
              className={`${index === 0 ? "pb-6" : index === subHeroStories.length - 1 ? "pt-6" : "py-6"}`}
            >
              <div className="flex gap-4">
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/category/${story.category}`}
                    className="text-[11px] font-bold uppercase tracking-wider text-brand-600 hover:underline"
                  >
                    {story.category}
                  </Link>

                  <h2 className="mt-1 font-editorial text-lg sm:text-xl font-bold leading-snug text-stone-950">
                    <Link
                      href={`/article/${story.slug}`}
                      className="hover:text-stone-700 transition-colors"
                    >
                      {story.title}
                    </Link>
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-sm text-stone-600 leading-relaxed">
                    {story.excerpt}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2 text-xs text-stone-500">
                    <Link href={authorPath(story.author)} className="font-medium text-stone-700 hover:text-brand-700 hover:underline">
                      {story.author.name}
                    </Link>
                    <span>•</span>
                    <span>{story.readingTimeMinutes} min read</span>
                  </div>
                </div>

                <Link
                  href={`/article/${story.slug}`}
                  className="group relative hidden sm:block h-24 w-32 shrink-0 overflow-hidden rounded-xs border border-stone-200 bg-stone-900"
                >
                  <Image
                    src={story.imageUrl}
                    alt={story.imageCaption}
                    fill
                    unoptimized={story.imageUrl.endsWith(".svg")}
                    sizes="128px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
