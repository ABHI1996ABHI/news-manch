"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Category } from "@/types/news";
import { externalProps, itemHref, menuCategories } from "@/lib/navigation";
import { siteConfig } from "@/config/site";

interface NavBarProps {
  categories: Category[];
}

const linkBase =
  "relative shrink-0 py-[22px] text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px]";
const linkIdle = "text-stone-200 hover:text-white after:bg-transparent hover:after:bg-white/40";
const linkActive = "text-white font-semibold after:bg-brand-500";
// Measured at the bold (active) weight so a highlighted item still fits.
const linkMeasure = linkBase.replace("font-medium", "font-semibold");

// Phone section tabs (white strip under the dark bar).
const tabBase =
  "relative shrink-0 py-3 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-sm";
const tabIdle = "text-stone-700 after:bg-transparent";
const tabActive = "font-semibold text-brand-700 after:bg-brand-600";

export function NavBar({ categories }: NavBarProps) {
  const pathname = usePathname();
  return <NavLinks categories={categories} pathname={pathname} />;
}

/** The primary navigation (also used as the Suspense fallback). */
export function NavLinks({ categories, pathname }: NavBarProps & { pathname: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const shown = menuCategories(categories);
  const mainCategories = shown.filter((c) => !c.inMoreMenu);
  const moreCategories = shown.filter((c) => c.inMoreMenu);

  // Desktop menu: show as many sections as fit on one line; the rest move
  // into "More" (tablets and small laptops would otherwise scroll sideways).
  const menuBoxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const [fitCount, setFitCount] = useState(mainCategories.length);
  const mainKey = mainCategories.map((c) => `${c.slug}:${c.name}`).join("|");
  const moreCount = moreCategories.length;

  useLayoutEffect(() => {
    const box = menuBoxRef.current;
    const measure = measureRef.current;
    const logo = logoRef.current;
    if (!box || !measure || !logo) return;
    const compute = () => {
      const available = box.clientWidth;
      if (!available) return; // phone layout: the desktop menu is hidden
      const gap = parseFloat(getComputedStyle(measure).columnGap) || 0;
      const widths = Array.from(measure.children, (el) => (el as HTMLElement).offsetWidth);
      const moreWidth = widths.pop() ?? 0;
      const homeWidth = widths.shift() ?? 0;
      // On very wide screens the logo sits outside the menu line.
      const logoWidth = getComputedStyle(logo).position === "absolute" ? 0 : logo.offsetWidth + gap;
      let used = logoWidth + homeWidth;
      let count = 0;
      for (let i = 0; i < widths.length; i++) {
        const next = used + gap + widths[i];
        const needsMore = i < widths.length - 1 || moreCount > 0;
        if (next + (needsMore ? gap + moreWidth : 0) > available) break;
        used = next;
        count++;
      }
      setFitCount(count);
    };
    compute();
    // Re-check on resize and when the web font finishes loading.
    const observer = new ResizeObserver(compute);
    observer.observe(box);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [mainKey, moreCount]);

  const menuMain = mainCategories.slice(0, fitCount);
  const menuMore = [...mainCategories.slice(fitCount), ...moreCategories];
  const moreIsActive = menuMore.some((c) => pathname === itemHref(c));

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

  // Phone menu: close on Escape.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  // Phone tabs: bring the current section's tab into view.
  useEffect(() => {
    const strip = tabsRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !active) return;
    strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <>
    <nav
      aria-label="Sections"
      className="sticky top-0 z-30 bg-ink-900 shadow-sm"
    >
      {/* Phones: menu button, logo, Subscribe; section tabs below. */}
      <div className="md:hidden">
        <div className="relative flex h-14 items-center gap-1.5 px-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-sections"
            aria-label={mobileMenuOpen ? "Close sections menu" : "Open sections menu"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-brand-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              {mobileMenuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
          <Link
            href="/"
            aria-label={`${siteConfig.name} — home`}
            onClick={closeMenu}
            className="absolute left-1/2 top-1/2 shrink-0 -translate-x-1/2 -translate-y-1/2 rounded-md bg-white px-2.5 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            <Image
              src="/brand/the-unfiltered-manch-logo-v2.webp"
              alt={siteConfig.name}
              width={80}
              height={56}
              priority
              className="h-11 w-auto"
            />
          </Link>
          <a
            href="#newsletter"
            onClick={closeMenu}
            className="ml-auto shrink-0 rounded-md border border-white/40 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-brand-400"
          >
            Subscribe
          </a>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-sections"
            className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-t border-white/15 px-4 py-3"
          >
            <div className="grid grid-cols-2 gap-1">
              <Link
                href="/"
                onClick={closeMenu}
                aria-current={isHome ? "page" : undefined}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Home
              </Link>
              {shown.map((category) => {
                const href = itemHref(category);
                return (
                  <Link
                    key={category.slug}
                    href={href}
                    {...externalProps(category)}
                    onClick={closeMenu}
                    aria-current={pathname === href ? "page" : undefined}
                    className={`rounded-md px-3 py-2.5 text-sm hover:bg-white/10 hover:text-white ${
                      pathname === href ? "bg-white/10 font-semibold text-white" : "text-stone-200"
                    }`}
                  >
                    {category.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div
          ref={tabsRef}
          className="no-scrollbar flex gap-5 overflow-x-auto border-b border-stone-200 bg-white px-4"
        >
          <Link href="/" aria-current={isHome ? "page" : undefined} className={`${tabBase} ${isHome ? tabActive : tabIdle}`}>
            Home
          </Link>
          {shown.map((category) => {
            const href = itemHref(category);
            const isActive = pathname === href;
            return (
              <Link
                key={category.slug}
                href={href}
                {...externalProps(category)}
                aria-current={isActive ? "page" : undefined}
                className={`${tabBase} ${isActive ? tabActive : tabIdle}`}
              >
                {category.name}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 max-md:hidden sm:px-6 lg:px-8">
        {/* Natural width of each item, for the fit calculation above. */}
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute h-0 w-0 gap-6 overflow-hidden md:flex"
        >
          <span className={linkMeasure}>Home</span>
          {mainCategories.map((category) => (
            <span key={category.slug} className={linkMeasure}>
              {category.name}
            </span>
          ))}
          <span className={`${linkMeasure} inline-flex items-center gap-1`}>
            More
            <svg viewBox="0 0 20 20" className="h-4 w-4" />
          </span>
        </div>
        <div ref={menuBoxRef} className="flex items-center justify-between gap-4">
          {/* overflow-x-clip: never widen the page, even before the fit runs. */}
          <div className="flex min-w-0 items-center gap-5 overflow-x-clip md:gap-6">
            {/* Logo: in the empty space left of the menu on wide screens (menu
                items keep their place), just before Home on narrower ones. */}
            <Link
              ref={logoRef}
              href="/"
              aria-label={`${siteConfig.name} — home`}
              className="my-0.5 shrink-0 rounded-md bg-white px-3 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 min-[1500px]:absolute min-[1500px]:top-1/2 min-[1500px]:right-[calc(50%+39.5rem)] min-[1500px]:my-0 min-[1500px]:-translate-y-1/2"
            >
              <Image
                src="/brand/the-unfiltered-manch-logo-v2.webp"
                alt={siteConfig.name}
                width={80}
                height={56}
                priority
                className="h-14 w-auto"
              />
            </Link>
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={`${linkBase} ${isHome ? linkActive : linkIdle}`}
            >
              Home
            </Link>

            {menuMain.map((category) => {
              const href = itemHref(category);
              const isActive = pathname === href;
              return (
                <Link
                  key={category.slug}
                  href={href}
                  {...externalProps(category)}
                  aria-current={isActive ? "page" : undefined}
                  className={`${linkBase} ${isActive ? linkActive : linkIdle}`}
                >
                  {category.name}
                </Link>
              );
            })}

            {menuMore.length > 0 && (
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
                    className="absolute right-0 top-full z-40 mt-1 w-48 rounded-md border border-stone-200 bg-white py-1 shadow-lg"
                  >
                    {menuMore.map((category) => {
                      const href = itemHref(category);
                      return (
                        <Link
                          key={category.slug}
                          href={href}
                          {...externalProps(category)}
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

        </div>
      </div>
    </nav>

    <MobileBottomBar
      isHome={isHome}
      menuOpen={mobileMenuOpen}
      onToggleMenu={() => setMobileMenuOpen((open) => !open)}
      onNavigate={closeMenu}
    />
    </>
  );
}

const barItem =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500";

/** Phones: fixed bar at the bottom of the screen. */
function MobileBottomBar({
  isHome,
  menuOpen,
  onToggleMenu,
  onNavigate,
}: {
  isHome: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onNavigate: () => void;
}) {
  const icon = "h-6 w-6";
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(0,0,0,0.06)] md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch">
        <Link
          href="/"
          onClick={onNavigate}
          aria-current={isHome ? "page" : undefined}
          className={`${barItem} ${isHome ? "text-brand-700" : "text-stone-600"}`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
          </svg>
          Home
        </Link>
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            onToggleMenu();
          }}
          aria-expanded={menuOpen}
          aria-controls="mobile-sections"
          className={`${barItem} ${menuOpen ? "text-brand-700" : "text-stone-600"}`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth={1.8}>
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </svg>
          Sections
        </button>
        <div className="flex flex-1 items-center justify-center">
          <a
            href="#newsletter"
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3.5 6 8.5 7 8.5-7" />
            </svg>
            Subscribe
          </a>
        </div>
        <button
          type="button"
          onClick={() => {
            onNavigate();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`${barItem} text-stone-600`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
          </svg>
          Top
        </button>
      </div>
    </nav>
  );
}
