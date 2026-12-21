import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";
import { CategoryBadge } from "@/components/CategoryBadge";
import { SectionHeading } from "@/components/home/SectionHeading";

/** Dark strip of stories that contain a video. */
export function VideoRow({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="videos-heading" className="rounded-md bg-ink-950 px-5 py-7 sm:px-8 sm:py-9">
      <SectionHeading id="videos-heading" title="Videos" size="lg" inverted />
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {articles.map((article) => (
          <article key={article.id} className="group relative">
            <div className="relative aspect-video overflow-hidden rounded-sm bg-ink-800">
              <Image
                src={article.imageUrl}
                alt=""
                fill
                unoptimized={article.imageUrl.endsWith(".svg")}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover opacity-90 transition duration-300 group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600/95 shadow-lg ring-4 ring-white/25 transition-transform group-hover:scale-110 motion-reduce:transition-none"
              >
                <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6 text-white" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </div>
            <div className="mt-3">
              <CategoryBadge slug={article.category} name={article.sectionName} asLabel />
              <h3 className="mt-2 line-clamp-3 font-display text-base font-semibold leading-snug text-white">
                <Link
                  href={`/article/${article.slug}`}
                  className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand-200 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand-400"
                >
                  <span className="sr-only">Video: </span>
                  {article.title}
                </Link>
              </h3>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
