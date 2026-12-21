"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { sectionLabel, useSections } from "@/components/admin/useSections";
import {
  fetchAllCmsArticles,
  seedFirestoreWithSampleArticles,
} from "@/lib/firestore-cms";
import { displayStatus, publishTimeMs } from "@/lib/article-schedule";
import { Article } from "@/types/news";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import {
  AlertIcon,
  ArticlesIcon,
  BoltIcon,
  ClockIcon,
  EyeIcon,
  LayersIcon,
  PenIcon,
  PlusIcon,
  StarIcon,
} from "@/components/admin/icons";
import {
  Notice,
  PageHeader,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  card,
  relativeTime,
} from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

const editedAt = (a: Article) => Date.parse(a.updatedAt ?? a.publishedAt);

export default function AdminDashboardPage() {
  const { firebaseInfo } = useAdminAuth();
  const sections = useSections();
  const categoryName = (slug: string) => sectionLabel(sections, slug);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Clock captured when data loads, so rendering stays pure.
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setError(null);
    try {
      setArticles(await fetchAllCmsArticles());
      setNow(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load articles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAllCmsArticles()
      .then((data) => {
        if (cancelled) return;
        setArticles(data);
        setNow(Date.now());
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load articles.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isLiveSite =
    firebaseInfo.isConfigured && !firebaseInfo.projectId?.includes("staging");

  const stats = useMemo(() => {
    const groups = { live: [] as Article[], scheduled: [] as Article[], draft: [] as Article[] };
    for (const a of articles) groups[displayStatus(a, now)].push(a);
    return {
      ...groups,
      breaking: groups.live.filter((a) => a.isBreaking),
      featured: groups.live.filter((a) => a.isFeaturedHero).sort((a, b) => publishTimeMs(b) - publishTimeMs(a)),
      subHeroes: groups.live.filter((a) => a.isSubHero),
      upcoming: [...groups.scheduled].sort((a, b) => publishTimeMs(a) - publishTimeMs(b)),
      oldestDrafts: [...groups.draft].sort((a, b) => editedAt(a) - editedAt(b)),
      missingSeo: groups.live.filter((a) => !a.seoDescription && !a.excerpt),
      recent: [...articles].sort((a, b) => editedAt(b) - editedAt(a)).slice(0, 6),
      coverage: sections.map((c) => ({
        ...c,
        count: articles.filter((a) => a.category === c.slug).length,
      })).sort((a, b) => b.count - a.count),
    };
  }, [articles, now, sections]);

  const maxCoverage = Math.max(1, ...stats.coverage.map((c) => c.count));

  const handleSeed = async () => {
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      const count = await seedFirestoreWithSampleArticles();
      setNotice(`Added ${count} sample articles.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add sample articles.");
    } finally {
      setSeeding(false);
    }
  };

  const kpis = [
    { label: "Live", value: stats.live.length, hint: "Visible to readers", Icon: EyeIcon, tone: "text-emerald-700 bg-emerald-50" },
    { label: "Scheduled", value: stats.scheduled.length, hint: "Will publish automatically", Icon: ClockIcon, tone: "text-sky-700 bg-sky-50" },
    { label: "Drafts", value: stats.draft.length, hint: "Only visible here", Icon: PenIcon, tone: "text-amber-800 bg-amber-50" },
    { label: "Breaking", value: stats.breaking.length, hint: "In the top ticker", Icon: BoltIcon, tone: "text-red-700 bg-red-50" },
  ];

  const canSeed = !isLiveSite && firebaseInfo.isConfigured;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="What's live, what's coming up, and what needs your attention."
        actions={
          <>
            <Link href="/admin/articles" className={btnSecondary}>
              <ArticlesIcon /> All articles
            </Link>
            <Link href="/admin/articles/new" className={btnPrimary}>
              <PlusIcon /> Write a story
            </Link>
          </>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {!loading && articles.length === 0 && (
        <div className={`${card} flex flex-col gap-4 border-dashed p-6 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className="font-editorial text-xl font-bold text-ink-900">No articles yet</h2>
            <p className="mt-1 text-sm text-stone-600">
              Write your first story.
              {canSeed && " On staging you can also load sample articles to try the site."}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {canSeed && (
              <button type="button" onClick={handleSeed} disabled={seeding} className={btnSecondary}>
                {seeding ? "Adding…" : "Load sample articles"}
              </button>
            )}
            <Link href="/admin/articles/new" className={btnPrimary}>
              <PlusIcon /> Write a story
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(({ label, value, hint, Icon, tone }) => (
          <div key={label} className={`${card} p-4`}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-stone-600">{label}</p>
              <span className={`rounded-md p-1.5 ${tone}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-editorial text-3xl font-bold tabular-nums text-ink-900">
              {loading ? "–" : value}
            </p>
            <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className={`${card} p-5`} aria-labelledby="coming-up">
          <h2 id="coming-up" className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <ClockIcon className="h-4 w-4 text-sky-700" /> Coming up
          </h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {stats.upcoming.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <Link href={`/admin/articles/${a.id}/edit`} className="block truncate text-sm font-medium text-stone-900 hover:text-brand-700">
                    {a.title}
                  </Link>
                  <p className="text-xs text-stone-500">
                    {new Date(publishTimeMs(a)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST · {categoryName(a.category)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-sky-800">
                  {relativeTime(publishTimeMs(a), now)}
                </span>
              </li>
            ))}
            {!loading && stats.upcoming.length === 0 && (
              <li className="py-3 text-sm text-stone-500">
                Nothing scheduled. Pick a future time in the editor&apos;s Publishing panel to schedule a story.
              </li>
            )}
          </ul>
        </section>

        <section className={`${card} p-5`} aria-labelledby="attention">
          <h2 id="attention" className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <AlertIcon className="h-4 w-4 text-amber-600" /> Needs attention
          </h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {stats.oldestDrafts.slice(0, 4).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <Link href={`/admin/articles/${a.id}/edit`} className="min-w-0 truncate text-sm font-medium text-stone-900 hover:text-brand-700">
                  {a.title}
                </Link>
                <span className="shrink-0 text-xs text-stone-500">
                  Draft · edited {relativeTime(editedAt(a), now)}
                </span>
              </li>
            ))}
            {stats.missingSeo.slice(0, 3).map((a) => (
              <li key={`seo-${a.id}`} className="flex items-center justify-between gap-3 py-2.5">
                <Link href={`/admin/articles/${a.id}/edit`} className="min-w-0 truncate text-sm font-medium text-stone-900 hover:text-brand-700">
                  {a.title}
                </Link>
                <span className="shrink-0 text-xs text-stone-500">No search description</span>
              </li>
            ))}
            {!loading && stats.oldestDrafts.length === 0 && stats.missingSeo.length === 0 && (
              <li className="py-3 text-sm text-stone-500">All clear: no open drafts or missing descriptions.</li>
            )}
          </ul>
        </section>

        <section className={`${card} p-5`} aria-labelledby="front-page">
          <div className="flex items-center justify-between">
            <h2 id="front-page" className="text-base font-semibold text-ink-900">Home page lineup</h2>
            <Link href="/admin/articles" className="text-xs font-semibold text-brand-700 hover:underline">
              Change placements
            </Link>
          </div>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
                <StarIcon className="h-3.5 w-3.5" /> Featured carousel ({stats.featured.length}/4)
              </dt>
              <dd className="mt-1 space-y-1">
                {stats.featured.map((a) => (
                  <Link key={a.id} href={`/admin/articles/${a.id}/edit`} className="block truncate font-medium text-stone-800 hover:text-brand-700">
                    {a.title}
                  </Link>
                ))}
                {stats.featured.length < 4 && (
                  <span className="block text-stone-500">
                    {stats.featured.length === 0 ? "None featured: " : "Remaining slots: "}filled with the newest live stories.
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-600">
                <LayersIcon className="h-3.5 w-3.5" /> Side stories ({stats.subHeroes.length})
              </dt>
              <dd className="mt-1 space-y-1">
                {stats.subHeroes.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/admin/articles/${a.id}/edit`} className="block truncate text-stone-800 hover:text-brand-700">
                    {a.title}
                  </Link>
                ))}
                {stats.subHeroes.length === 0 && <span className="text-stone-500">None pinned.</span>}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-red-700">
                <BoltIcon className="h-3.5 w-3.5" /> Breaking ticker ({stats.breaking.length})
              </dt>
              <dd className="mt-1 space-y-1">
                {stats.breaking.slice(0, 3).map((a) => (
                  <Link key={a.id} href={`/admin/articles/${a.id}/edit`} className="block truncate text-stone-800 hover:text-brand-700">
                    {a.title}
                  </Link>
                ))}
                {stats.breaking.length === 0 && <span className="text-stone-500">Ticker hidden.</span>}
              </dd>
            </div>
          </dl>
        </section>

        <section className={`${card} p-5`} aria-labelledby="coverage">
          <h2 id="coverage" className="text-base font-semibold text-ink-900">Stories by category</h2>
          <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {stats.coverage.map((c) => (
              <li key={c.slug}>
                <div className="flex items-center justify-between text-xs">
                  <span className={c.count === 0 ? "text-stone-400" : "font-medium text-stone-700"}>{c.name}</span>
                  <span className="font-mono tabular-nums text-stone-500">{c.count}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${(c.count / maxCoverage) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={`${card} overflow-hidden`} aria-labelledby="recent">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
          <h2 id="recent" className="text-base font-semibold text-ink-900">Recently updated</h2>
          <Link href="/admin/articles" className="text-xs font-semibold text-brand-700 hover:underline">
            View all ({articles.length})
          </Link>
        </div>
        <ul className="divide-y divide-stone-100">
          {stats.recent.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-stone-50">
              <div className="min-w-0">
                <Link href={`/admin/articles/${a.id}/edit`} className="block truncate text-sm font-semibold text-stone-900 hover:text-brand-700">
                  {a.title}
                </Link>
                <p className="text-xs text-stone-500">
                  {categoryName(a.category)} · {a.author.name} · updated {relativeTime(editedAt(a), now)}
                </p>
              </div>
              <StatusBadge status={displayStatus(a, now)} />
            </li>
          ))}
          {loading && (
            <li className="px-5 py-8">
              <LogoLoader size="sm" />
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
