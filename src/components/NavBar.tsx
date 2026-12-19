"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Category } from "@/types/news";
import { menuCategories } from "@/lib/navigation";
import { siteConfig } from "@/config/site";

interface NavBarProps {
  categories: Category[];
}

const linkBase =
  "relative shrink-0 py-[22px] text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px]";
const linkIdle = "text-stone-200 hover:text-white after:bg-transparent hover:after:bg-white/40";
const linkActive = "text-white font-semibold after:bg-brand-500";

export function NavBar({ categories }: NavBarProps) {
  const pathname = usePathname();
  return <NavLinks categories={categories} pathname={pathname} />;
}

/** The primary navigation (also used as the Suspense fallback). */
export function NavLinks({ categories, pathname }: NavBarProps & { pathname: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const shown = menuCategories(categories);
  const mainCategories = shown.filter((c) => !c.inMoreMenu);
  const moreCategories = shown.filter((c) => c.inMoreMenu);
  const moreIsActive = moreCategories.some((c) => pathname === `/category/${c.slug}`);

  // Close the "More" dropdown on outside click or Escape.
  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  return (
    <nav
      aria-label="Sections"
      className="sticky top-0 z-30 bg-ink-900 shadow-sm"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="no-scrollbar flex min-w-0 items-center gap-5 overflow-x-auto md:gap-6 md:overflow-visible">
            {/* Logo: in the empty space left of the menu on wide screens (menu
                items keep their place), just before Home on narrower ones. */}
            <Link
              href="/"
              aria-label={`${siteConfig.name} — home`}
              className="my-1 shrink-0 rounded-md bg-white px-1.5 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 min-[1500px]:absolute min-[1500px]:top-1/2 min-[1500px]:right-[calc(50%+39.5rem)] min-[1500px]:my-0 min-[1500px]:-translate-y-1/2"
            >
              <Image
                src="/brand/the-unfiltered-manch-logo-v2.webp"
                alt={siteConfig.name}
                width={74}
                height={52}
                priority
                className="h-12 w-auto min-[1500px]:h-13"
              />
            </Link>
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={`${linkBase} ${isHome ? linkActive : linkIdle}`}
            >
              Home
            </Link>

            {mainCategories.map((category) => {
              const href = `/category/${category.slug}`;
              const isActive = pathname === href;
              return (
                <Link
                  key={category.slug}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`${linkBase} ${isActive ? linkActive : linkIdle}`}
                >
                  {category.name}
                </Link>
              );
            })}

            {moreCategories.length > 0 && (
              <div ref={moreRef} className="relative hidden md:block">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((open) => !open)}
                  className={`${linkBase} inline-flex cursor-pointer items-center gap-1 ${moreIsActive ? linkActive : linkIdle}`}
                >
                  More
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
                    <path d="M5.25 7.5 10 12.25 14.75 7.5z" />
                  </svg>
                </button>
                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full z-40 mt-1 w-48 rounded-md border border-stone-200 bg-white py-1 shadow-lg"
                  >
                    {moreCategories.map((category) => {
                      const href = `/category/${category.slug}`;
                      return (
                        <Link
                          key={category.slug}
                          href={href}
                          role="menuitem"
                          onClick={() => setMoreOpen(false)}
                          className={`block px-4 py-2 text-sm ${
                            pathname === href
                              ? "bg-stone-100 font-semibold text-ink-950"
                              : "text-stone-700 hover:bg-stone-50 hover:text-ink-950"
                          }`}
                        >
                          {category.name}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-sections"
            className="my-2 shrink-0 rounded-md border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 md:hidden"
          >
            {mobileMenuOpen ? "Close" : "Sections"}
          </button>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-sections" className="border-t border-white/15 py-3 md:hidden">
            <div className="grid grid-cols-2 gap-1">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Home
              </Link>
              {shown.map((category) => (
                <Link
                  key={category.slug}
                  href={`/category/${category.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm text-stone-200 hover:bg-white/10 hover:text-white"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
