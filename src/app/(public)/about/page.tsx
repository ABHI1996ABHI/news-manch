import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { InfoPage } from "@/components/InfoPage";
import { menuCategories } from "@/lib/navigation";
import { getAllArticles, getCategories } from "@/lib/news-service";

const INTRO = `${siteConfig.name} is an independent Indian news website. We report the stories that matter to readers across India, in English and Hindi, and we say plainly what we know, how we know it and what we don't know yet.`;

export const metadata: Metadata = {
  title: "About Us",
  description: INTRO,
  alternates: { canonical: "/about" },
  openGraph: { type: "website", title: `About Us | ${siteConfig.name}`, description: INTRO },
};

export default async function AboutPage() {
  const [categories, articles] = await Promise.all([getCategories(), getAllArticles()]);
  const sections = menuCategories(categories);

  // Writers with a byline on the site, most stories first.
  const writers = [
    ...articles
      .reduce((map, a) => {
        const entry = map.get(a.author.id) ?? { id: a.author.id, name: a.author.name, role: a.author.role, count: 0 };
        entry.count += 1;
        return map.set(a.author.id, entry);
      }, new Map<string, { id: string; name: string; role: string; count: number }>())
      .values(),
  ].sort((a, b) => b.count - a.count);

  return (
    <InfoPage path="/about" title="About Us" intro={INTRO} schemaType="AboutPage" updated="2026-12-19">
      <h2>Who we are</h2>
      <p>
        {siteConfig.name} — “{siteConfig.tagline}” — is a digital newsroom for Indian readers. A <em>manch</em> is a
        stage or platform where people speak openly, and that is what we want to be: a place where the news is
        told straight, without spin and without sensationalism.
      </p>
      <p>
        We publish in English and Hindi, so readers can follow the news in the language they are most comfortable
        with. Every story carries the name of the person who wrote it and the date it was published.
      </p>

      <h2>What we cover</h2>
      <p>
        We cover politics, business, entertainment, lifestyle, travel, fashion, auto, sport, technology, science,
        culture and world affairs, along with opinion pieces and podcasts. Our sections:
      </p>
      <ul>
        {sections.map((c) => (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`}>{c.name}</Link>
            {c.description ? ` — ${c.description}` : null}
          </li>
        ))}
      </ul>

      <h2>How we work</h2>
      <p>
        We check facts before we publish, we name our sources wherever we can, and we keep news and opinion
        apart: opinion pieces appear in the <Link href="/category/opinion">Opinion</Link> section and are clearly
        labelled. Our stories are written and edited by people. When we get something wrong, we correct it and say
        so. Our <Link href="/editorial-policy">Editorial Policy</Link> explains these standards in full.
      </p>

      {writers.length > 0 && (
        <>
          <h2>Our writers</h2>
          <ul>
            {writers.map((w) => (
              <li key={w.id}>
                <Link href={`/author/${encodeURIComponent(w.id)}`}>{w.name}</Link>
                {w.role ? `, ${w.role}` : null}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Get in touch</h2>
      <p>
        Have a story tip, a correction or feedback? Write to us at{" "}
        <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>, or see our{" "}
        <Link href="/contact">Contact</Link> page. You can also get our top stories by email through the newsletter
        at the bottom of every page.
      </p>
    </InfoPage>
  );
}
