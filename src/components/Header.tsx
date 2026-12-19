import { Suspense } from "react";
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
          {/* Utility strip (the logo lives in the menu bar below) */}
          <div className="flex items-center justify-between gap-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-3 text-stone-700">
              <TodayDate className="truncate font-medium" />
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-stone-300 sm:block" />
              <span className="hidden items-center gap-1.5 font-semibold uppercase tracking-wider text-brand-700 sm:inline-flex">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                {siteConfig.edition}
              </span>
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-stone-300 md:block" />
              <span className="hidden font-semibold uppercase tracking-[0.2em] text-stone-600 md:inline">
                {siteConfig.tagline}
              </span>
            </div>
            <a
              href="#newsletter"
              className="shrink-0 rounded-md bg-ink-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Subscribe
            </a>
          </div>

        </div>
      </header>

      <Suspense fallback={<NavLinks categories={categories} pathname="" />}>
        <NavBar categories={categories} />
      </Suspense>
    </>
  );
}
