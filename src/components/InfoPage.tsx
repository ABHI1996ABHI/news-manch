import Link from "next/link";
import type { ReactNode } from "react";
import { PUBLISHER_ID, WEBSITE_ID, absoluteUrl, breadcrumbJsonLd, jsonLdHtml } from "@/lib/seo";

interface InfoPageProps {
  /** Page path, e.g. "/about". */
  path: string;
  title: string;
  intro: string;
  /** schema.org type of the page: AboutPage, ContactPage or WebPage. */
  schemaType: "AboutPage" | "ContactPage" | "WebPage";
  /** ISO date the text was last changed (shown and used in the markup). */
  updated: string;
  /** Shown between the header and the text (e.g. a contact box). */
  lead?: ReactNode;
  children: ReactNode;
}

/** Layout for the site's own pages (About, Contact, Editorial Policy). */
export function InfoPage({ path, title, intro, schemaType, updated, lead, children }: InfoPageProps) {
  const url = absoluteUrl(path);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": schemaType,
        "@id": url,
        url,
        name: title,
        description: intro,
        dateModified: updated,
        inLanguage: "en-IN",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PUBLISHER_ID },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: title, path },
      ]),
    ],
  };

  return (
    <article className="mx-auto max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href="/" className="hover:text-stone-900 hover:underline">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="font-semibold uppercase tracking-wider text-brand-600">{title}</span>
      </nav>

      <header className="mt-4 border-b border-stone-200 pb-6">
        <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink-950 sm:text-4xl md:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-stone-600 sm:text-lg">{intro}</p>
        <p className="mt-3 text-xs text-stone-500">
          Last updated{" "}
          <time dateTime={updated}>
            {new Date(updated).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}
          </time>
        </p>
      </header>

      {lead && <div className="mt-8">{lead}</div>}
      <div className="editorial-prose no-dropcap mt-8">{children}</div>
    </article>
  );
}
