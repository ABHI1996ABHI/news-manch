"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Category } from "@/types/news";

interface NavBarProps {
  categories: Category[];
}

const linkBase =
  "shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wide uppercase transition-colors rounded-xs";
const linkIdle = "text-stone-700 hover:bg-stone-200/70 hover:text-stone-950";
const linkActive = "bg-stone-900 text-white";

export function NavBar({ categories }: NavBarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const mainCategories = categories.filter((c) => !c.inMoreMenu);
  const moreCategories = categories.filter((c) => c.inMoreMenu);
  const moreIsActive = moreCategories.some(
    (c) => pathname === `/category/${c.slug}`
  );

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
      aria-label="Primary categories"
      className="sticky top-0 z-30 border-b border-stone-300 bg-[#faf9f6]/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between md:justify-center py-2.5">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar md:gap-2 md:overflow-visible">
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
                  className={`${linkBase} cursor-pointer ${
                    moreIsActive ? linkActive : linkIdle
                  }`}
                >
                  More ▾
                </button>
                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-1.5 w-48 rounded-xs border border-stone-200 bg-white py-1 shadow-lg"
                  >
                    {moreCategories.map((category) => {
                      const href = `/category/${category.slug}`;
                      return (
                        <Link
                          key={category.slug}
                          href={href}
                          role="menuitem"
                          onClick={() => setMoreOpen(false)}
                          className={`block px-4 py-2 text-sm font-medium ${
                            pathname === href
                              ? "bg-stone-100 text-stone-950"
                              : "text-stone-700 hover:bg-stone-50 hover:text-stone-950"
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
            aria-label="Toggle sections overview"
            className="ml-2 shrink-0 rounded border border-stone-300 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-200 md:hidden"
          >
            {mobileMenuOpen ? "Close" : "Sections"}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-stone-200 py-3 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded px-3 py-2 text-sm font-semibold text-stone-900 hover:bg-stone-200/70"
              >
                Home
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.slug}
                  href={`/category/${category.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200/70 hover:text-stone-950"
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
