import Image from "next/image";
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
              aria-label={`${siteConfig.name} — home`}
              className="inline-block rounded-md bg-white px-4 py-3"
            >
              <Image
                src="/brand/the-unfiltered-manch-logo.webp"
                alt={siteConfig.name}
                width={811}
                height={250}
                className="h-12 w-auto"
              />
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-400">
              {siteConfig.description}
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
                  Home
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
              About
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              {siteConfig.tagline}. Independent journalism you can trust.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-stone-800 pt-6 text-xs text-stone-500">
          <p>
            © 2026 {siteConfig.name}. All rights reserved.
          </p>
          <p>{siteConfig.edition}</p>
        </div>
      </div>
    </footer>
  );
}
