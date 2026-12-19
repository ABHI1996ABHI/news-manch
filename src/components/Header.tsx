import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Category } from "@/types/news";
import { NavBar, NavLinks } from "@/components/NavBar";
import { TodayDate } from "@/components/TodayDate";

interface HeaderProps {
  categories: Category[];
}

export function Header({ categories }: HeaderProps) {
  return (
    <>
      <header className="bg-[#faf9f6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Utility strip */}
          <div className="flex items-center justify-between gap-3 border-b border-stone-300 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-3 text-stone-700">
              <TodayDate className="truncate font-medium" />
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-stone-300 sm:block" />
              <span className="hidden items-center gap-1.5 font-semibold uppercase tracking-wider text-brand-700 sm:inline-flex">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                {siteConfig.edition}
              </span>
            </div>
            <a
              href="#newsletter"
              className="shrink-0 rounded-md bg-ink-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Subscribe
            </a>
          </div>

          {/* Masthead */}
          <div className="flex flex-col items-center py-3 sm:py-4">
            <Link href="/" aria-label={`${siteConfig.name} — home`} className="inline-block">
              <Image
                src="/brand/the-unfiltered-manch-logo-v2.webp"
                alt={siteConfig.name}
                width={1022}
                height={718}
                priority
                className="h-20 w-auto sm:h-26 md:h-30"
              />
            </Link>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-stone-600">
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
