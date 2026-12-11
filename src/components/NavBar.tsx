"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Category } from "@/types/news";

interface NavBarProps {
  categories: Category[];
}

export function NavBar({ categories }: NavBarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = pathname === "/";

  return (
    <nav
      aria-label="Primary categories"
      className="sticky top-0 z-30 border-b border-stone-300 bg-[#faf9f6]/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between md:justify-center py-2.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar md:gap-2">
            <Link
              href="/"
              className={`shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wide uppercase transition-colors rounded-xs ${
                isHome
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-200/70 hover:text-stone-950"
              }`}
            >
              Front Page
            </Link>

            {categories.map((category) => {
              const href = `/category/${category.slug}`;
              const isActive = pathname === href;
              return (
                <Link
                  key={category.slug}
                  href={href}
                  className={`shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold tracking-wide uppercase transition-colors rounded-xs ${
                    isActive
                      ? "bg-stone-900 text-white"
                      : "text-stone-700 hover:bg-stone-200/70 hover:text-stone-950"
                  }`}
                >
                  {category.name}
                </Link>
              );
            })}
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
                Front Page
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
