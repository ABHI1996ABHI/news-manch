import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Category } from "@/types/news";

interface FooterProps {
  categories: Category[];
}

export function Footer({ categories }: FooterProps) {
  return (
    <footer className="mt-16 border-t-2 border-stone-900 bg-stone-950 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="font-editorial text-2xl sm:text-3xl font-bold text-white"
            >
              {siteConfig.name}
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-400">
              {siteConfig.description}
            </p>
            <p className="mt-4 text-xs text-stone-500">
              Data architecture powered by{" "}
              <code className="rounded bg-stone-900 px-1.5 py-0.5 text-stone-300">
                src/lib/news-service.ts
              </code>{" "}
              — ready to connect your live News API or Headless CMS.
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white">
              News Desks
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Front Page
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/category/${category.slug}`}
                    className="text-stone-400 hover:text-white transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white">
              Developer Feeds
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/api/news"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  All Articles JSON (/api/news)
                </Link>
              </li>
              <li>
                <Link
                  href="/api/news?category=technology"
                  className="text-stone-400 hover:text-white transition-colors"
                >
                  Tech Feed (/api/news?category=technology)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-stone-800 pt-6 text-xs text-stone-500">
          <p>
            © 2026 {siteConfig.name}. Built with Next.js, TypeScript, and
            Tailwind CSS.
          </p>
          <p>{siteConfig.edition}</p>
        </div>
      </div>
    </footer>
  );
}
