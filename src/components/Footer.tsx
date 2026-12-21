import Image from "next/image";
import { externalProps, itemHref, menuCategories } from "@/lib/navigation";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Category } from "@/types/news";
import { NewsletterForm } from "@/components/NewsletterForm";

interface FooterProps {
  categories: Category[];
}

export function Footer({ categories }: FooterProps) {
  return (
    <footer className="mt-16 bg-ink-900 text-stone-300 max-md:mt-10 max-md:pb-[calc(4rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Newsletter */}
        <section
          id="newsletter"
          aria-labelledby="newsletter-heading"
          className="grid scroll-mt-20 grid-cols-1 max-md:scroll-mt-32 items-center gap-8 border-b border-ink-700 py-10 md:grid-cols-2"
        >
          <div>
            <Link
              href="/"
              aria-label={`${siteConfig.name} — home`}
              className="inline-block rounded-md bg-white px-3.5 py-2.5"
            >
              <Image
                src="/brand/the-unfiltered-manch-logo-v2.webp"
                alt={siteConfig.name}
                width={91}
                height={64}
                className="h-16 w-auto"
              />
            </Link>
            <h2 id="newsletter-heading" className="mt-4 font-display text-xl font-semibold text-white">
              Get the morning briefing
            </h2>
            <p className="mt-1.5 max-w-md font-serif text-sm leading-relaxed text-stone-400">
              The day&apos;s top stories from our newsroom, in your inbox. No spam; unsubscribe anytime.
            </p>
          </div>
          <NewsletterForm source="footer" tone="dark" />
        </section>

        {/* Sections */}
        <nav aria-label="All sections" className="border-b border-ink-700 py-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <Link href="/" className="text-stone-400 transition-colors hover:text-white">
                Home
              </Link>
            </li>
            {menuCategories(categories).map((category) => (
              <li key={category.slug}>
                <Link
                  href={itemHref(category)}
                  {...externalProps(category)}
                  className="text-stone-400 transition-colors hover:text-white"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col items-center justify-between gap-3 py-6 text-xs text-stone-500 sm:flex-row">
          <p>
            © 2026 {siteConfig.name}. All rights reserved.
          </p>
          <nav aria-label="About the site">
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
              {[
                { href: "/gallery", label: "Photo Galleries" },
                { href: "/about", label: "About Us" },
                { href: "/contact", label: "Contact" },
                { href: "/editorial-policy", label: "Editorial Policy" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-stone-400 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>{siteConfig.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
