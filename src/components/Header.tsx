import { Suspense } from "react";
import Image from "next/image";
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
            <span className="hidden sm:inline font-semibold uppercase tracking-wider text-brand-600">
              {siteConfig.tagline}
            </span>
          </div>

          {/* Masthead */}
          <div className="py-5 sm:py-6 flex justify-center">
            <Link href="/" aria-label={`${siteConfig.name} — home`} className="inline-block">
              <Image
                src="/brand/the-unfiltered-manch-logo.webp"
                alt={siteConfig.name}
                width={811}
                height={250}
                priority
                className="h-16 w-auto sm:h-20 md:h-24"
              />
            </Link>
          </div>
        </div>
      </header>

      <Suspense fallback={<NavBarFallback categories={categories} />}>
        <NavBar categories={categories} />
      </Suspense>
    </>
  );
}
