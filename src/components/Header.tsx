import { Suspense } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Category } from "@/types/news";
import { NavBar } from "@/components/NavBar";

interface HeaderProps {
  categories: Category[];
  latestEditionDate: string;
}

function NavBarFallback({ categories }: { categories: Category[] }) {
  return (
    <nav
      aria-label="Primary categories"
      className="sticky top-0 z-30 border-b border-stone-300 bg-[#faf9f6]/95"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-start md:justify-center py-2.5 gap-1 md:gap-2 overflow-x-auto">
          <Link
            href="/"
            className="shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wide uppercase text-stone-700 rounded-xs"
          >
            Home
          </Link>
          {categories.filter((c) => !c.inMoreMenu).map((category) => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              className="shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wide uppercase text-stone-700 rounded-xs"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

export function Header({ categories, latestEditionDate }: HeaderProps) {
  return (
    <>
      <header className="border-b-2 border-stone-900 bg-[#faf9f6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top utility strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 py-2 text-xs text-stone-600">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-stone-900">
                {latestEditionDate}
              </span>
              <span className="hidden sm:inline text-stone-300">|</span>
              <span className="hidden sm:inline">{siteConfig.edition}</span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/api/news"
                className="font-mono text-[11px] font-medium text-stone-600 hover:text-stone-950 underline underline-offset-2"
              >
                JSON Feed
              </Link>
              <Link
                href="/admin"
                className="rounded-xs bg-stone-900 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-red-700 transition-colors"
              >
                Admin CMS
              </Link>
            </div>
          </div>

          {/* Masthead */}
          <div className="py-6 sm:py-8 text-center">
            <Link href="/" className="inline-block group">
              <span className="block font-editorial text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-stone-950 group-hover:text-stone-800 transition-colors">
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-2 text-xs sm:text-sm tracking-widest uppercase text-stone-500">
              {siteConfig.tagline}
            </p>
          </div>
        </div>
      </header>

      <Suspense fallback={<NavBarFallback categories={categories} />}>
        <NavBar categories={categories} />
      </Suspense>
    </>
  );
}
