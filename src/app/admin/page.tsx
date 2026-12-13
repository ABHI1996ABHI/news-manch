"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/data/mock-news";
import {
  fetchAllCmsArticles,
  seedFirestoreWithSampleArticles,
} from "@/lib/firestore-cms";
import { formatShortDate } from "@/lib/format";
import { Article } from "@/types/news";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";

export default function AdminOverviewPage() {
  const { firebaseInfo } = useAdminAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllCmsArticles();
      setArticles(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load CMS articles."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAllCmsArticles()
      .then((data) => {
        if (!cancelled) setArticles(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load CMS articles."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSeedFirestore = async () => {
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      const count = await seedFirestoreWithSampleArticles();
      setNotice(
        `Seeded ${count} starter articles into Cloud Firestore ("articles" collection).`
      );
      await refreshArticles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to seed sample articles to Firestore."
      );
    } finally {
      setSeeding(false);
    }
  };

  const publishedArticles = articles.filter(
    (a) => (a.status ?? "published") === "published"
  );
  const draftArticles = articles.filter((a) => a.status === "draft");
  const leadHero = publishedArticles.find((a) => a.isFeaturedHero);
  const breakingStories = publishedArticles.filter((a) => a.isBreaking);
  const subHeroStories = publishedArticles.filter((a) => a.isSubHero);

  const categoryCounts = CATEGORIES.map((cat) => ({
    ...cat,
    count: articles.filter((a) => a.category === cat.slug).length,
  }));
  const maxCategoryCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold text-stone-950">
            Newsroom Overview
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Monitor editorial inventory, front-page hero placements, and live
            breaking alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/articles"
            className="rounded-xs border border-stone-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-stone-800 hover:border-stone-900 transition-colors"
          >
            Manage Articles
          </Link>
          <Link
            href="/admin/articles/new"
            className="rounded-xs bg-red-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600 transition-colors"
          >
            + Write New Story
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xs border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xs border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* Empty Firestore Seeding Prompt */}
      {!loading && firebaseInfo.isConfigured && articles.length === 0 && (
        <div className="rounded-xs border-2 border-dashed border-stone-400 bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-editorial text-xl font-bold text-stone-950">
              Your Cloud Firestore &ldquo;articles&rdquo; collection is empty
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Populate Firestore with the 14 starter news articles across the
              starter categories in one click, or start writing from scratch.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeedFirestore}
            disabled={seeding}
            className="shrink-0 rounded-xs bg-stone-950 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
          >
            {seeding ? "Seeding Firestore..." : "Seed 14 Starter Articles"}
          </button>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xs border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Total Stories
          </p>
          <p className="mt-2 font-editorial text-3xl font-bold text-stone-950">
            {loading ? "—" : articles.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Across {CATEGORIES.length} editorial desks
          </p>
        </div>

        <div className="rounded-xs border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Published Live
          </p>
          <p className="mt-2 font-editorial text-3xl font-bold text-stone-950">
            {loading ? "—" : publishedArticles.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Visible on public newspaper
          </p>
        </div>

        <div className="rounded-xs border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Drafts
          </p>
          <p className="mt-2 font-editorial text-3xl font-bold text-stone-950">
            {loading ? "—" : draftArticles.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Private to Newsroom Studio
          </p>
        </div>

        <div className="rounded-xs border border-stone-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            Breaking Alerts
          </p>
          <p className="mt-2 font-editorial text-3xl font-bold text-stone-950">
            {loading ? "—" : breakingStories.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Rotating in live top ticker
          </p>
        </div>
      </div>

      {/* Front-Page Placements + Section Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Active Front-Page Lineup */}
        <section className="lg:col-span-7 rounded-xs border border-stone-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <h2 className="font-editorial text-xl font-bold text-stone-950">
              Active Front-Page Lineup
            </h2>
            <Link
              href="/admin/articles"
              className="text-xs font-semibold text-red-700 hover:underline"
            >
              Change Placements →
            </Link>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
              ★ Primary Lead Hero
            </p>
            {leadHero ? (
              <div className="mt-1.5 flex items-start justify-between gap-3 rounded-xs border border-stone-200 bg-stone-50 p-3.5">
                <div>
                  <p className="font-editorial text-base font-bold text-stone-950">
                    {leadHero.title}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    {leadHero.category.toUpperCase()} · By{" "}
                    {leadHero.author.name}
                  </p>
                </div>
                <Link
                  href={`/admin/articles/${leadHero.id}/edit`}
                  className="shrink-0 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-stone-900"
                >
                  Edit
                </Link>
              </div>
            ) : (
              <p className="mt-1 text-sm text-stone-500">
                No lead hero pinned (newest published story is used
                automatically).
              </p>
            )}
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
              ◆ Secondary Sub-Hero Stack ({subHeroStories.length})
            </p>
            <ul className="mt-2 divide-y divide-stone-100">
              {subHeroStories.slice(0, 3).map((story) => (
                <li
                  key={story.id}
                  className="py-2 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate font-medium text-stone-800">
                    {story.title}
                  </span>
                  <Link
                    href={`/admin/articles/${story.id}/edit`}
                    className="shrink-0 text-xs font-semibold text-stone-500 hover:text-stone-950"
                  >
                    Edit
                  </Link>
                </li>
              ))}
              {subHeroStories.length === 0 && (
                <li className="py-2 text-xs text-stone-500">
                  No sub-hero stories pinned.
                </li>
              )}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              ⚡ Live Breaking News Ticker ({breakingStories.length})
            </p>
            <ul className="mt-2 divide-y divide-stone-100">
              {breakingStories.map((story) => (
                <li
                  key={story.id}
                  className="py-2 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate text-stone-700">{story.title}</span>
                  <Link
                    href={`/admin/articles/${story.id}/edit`}
                    className="shrink-0 text-xs font-semibold text-stone-500 hover:text-stone-950"
                  >
                    Edit
                  </Link>
                </li>
              ))}
              {breakingStories.length === 0 && (
                <li className="py-2 text-xs text-stone-500">
                  No breaking headlines active—ticker is hidden.
                </li>
              )}
            </ul>
          </div>
        </section>

        {/* Section Coverage Breakdown */}
        <section className="lg:col-span-5 rounded-xs border border-stone-200 bg-white p-6">
          <div className="border-b border-stone-200 pb-3">
            <h2 className="font-editorial text-xl font-bold text-stone-950">
              Coverage by Desk
            </h2>
          </div>

          <div className="mt-4 space-y-3.5">
            {categoryCounts.map((cat) => {
              const pct = Math.round((cat.count / maxCategoryCount) * 100);
              return (
                <div key={cat.slug}>
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                    <span>{cat.name}</span>
                    <span className="font-mono text-stone-500">
                      {cat.count}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-stone-900"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Dispatches */}
      <section className="rounded-xs border border-stone-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h2 className="font-editorial text-xl font-bold text-stone-950">
            Recent Stories
          </h2>
          <Link
            href="/admin/articles"
            className="text-xs font-semibold uppercase tracking-wider text-red-700 hover:underline"
          >
            View All ({articles.length}) →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-6 py-3">Headline</th>
                <th className="px-4 py-3">Desk</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {articles.slice(0, 6).map((article) => {
                const isPublished =
                  (article.status ?? "published") === "published";
                return (
                  <tr key={article.id} className="hover:bg-stone-50/80">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-stone-900 line-clamp-1">
                        {article.title}
                      </p>
                      <p className="text-xs text-stone-500">
                        By {article.author.name}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold uppercase text-stone-600">
                      {article.category}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isPublished
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-500 whitespace-nowrap">
                      {formatShortDate(article.publishedAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap space-x-3">
                      <Link
                        href={`/admin/articles/${article.id}/edit`}
                        className="text-xs font-semibold text-stone-800 hover:text-red-700"
                      >
                        Edit
                      </Link>
                      {isPublished && (
                        <Link
                          href={`/article/${article.slug}`}
                          target="_blank"
                          className="text-xs font-medium text-stone-500 hover:text-stone-900"
                        >
                          View ↗
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && articles.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-stone-500"
                  >
                    No stories found yet. Click &ldquo;+ Write New Story&rdquo;
                    to publish your first dispatch.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
