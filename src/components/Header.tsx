import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Category } from "@/types/news";
import { NavBar, NavLinks } from "@/components/NavBar";

interface HeaderProps {
  categories: Category[];
  latestEditionDate: string;
}

export function Header({ categories, latestEditionDate }: HeaderProps) {
  return (
    <>
      <header className="bg-[#faf9f6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Utility strip */}
          <div className="flex items-center justify-between gap-3 border-b border-stone-300 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-3 text-stone-600">
              <span className="truncate font-mono">{latestEditionDate}</span>
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-stone-300 sm:block" />
              <span className="hidden font-medium text-stone-800 sm:inline">{siteConfig.edition}</span>
            </div>
            <a
              href="#newsletter"
              className="shrink-0 rounded-md bg-ink-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Subscribe
            </a>
          </div>

          {/* Masthead */}
          <div className="flex flex-col items-center py-5 sm:py-7">
            <Link href="/" aria-label={`${siteConfig.name} — home`} className="inline-block">
              <Image
                src="/brand/the-unfiltered-manch-logo.webp"
                alt={siteConfig.name}
                width={811}
                height={250}
                priority
                className="h-14 w-auto sm:h-18 md:h-20"
              />
            </Link>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-600">
              {siteConfig.tagline}
            </p>
          </div>
        </div>
      </header>

      <Suspense fallback={<NavLinks categories={categories} pathname="" />}>
        <NavBar categories={categories} />
      </Suspense>
    </>
  );
}
