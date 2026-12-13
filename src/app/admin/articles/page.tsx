"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/data/mock-news";
import {
  deleteCmsArticle,
  fetchAllCmsArticles,
  patchCmsArticleFlags,
} from "@/lib/firestore-cms";
import { formatShortDate } from "@/lib/format";
import { Article } from "@/types/news";

type StatusFilter = "all" | "published" | "draft";
type PlacementFilter = "all" | "hero" | "subhero" | "breaking" | "trending";

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [placementFilter, setPlacementFilter] =
    useState<PlacementFilter>("all");

  useEffect(() => {
    let cancelled = false;
    fetchAllCmsArticles()
      .then((data) => {
        if (!cancelled) setArticles(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load articles."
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

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const status = article.status ?? "published";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (categoryFilter !== "all" && article.category !== categoryFilter) {
        return false;
      }
      if (placementFilter === "hero" && !article.isFeaturedHero) return false;
      if (placementFilter === "subhero" && !article.isSubHero) return false;
      if (placementFilter === "breaking" && !article.isBreaking) return false;
      if (placementFilter === "trending" && !article.isTrending) return false;

      if (q) {
        const haystack =
          `${article.title} ${article.subtitle} ${article.slug} ${article.author.name}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    articles,
    searchQuery,
    statusFilter,
    categoryFilter,
    placementFilter,
  ]);

  const handleToggleFlag = async (
    article: Article,
    patch: Partial<
      Pick<
        Article,
        | "status"
        | "isFeaturedHero"
        | "isSubHero"
        | "isBreaking"
        | "isTrending"
      >
    >
  ) => {
    setBusyId(article.id);
    setError(null);
    try {
      const applied = await patchCmsArticleFlags(article.id, patch, article);
      setArticles((prev) =>
        prev.map((item) => {
          if (item.id === article.id) {
            return { ...item, ...applied };
          }
          if (patch.isFeaturedHero && item.isFeaturedHero) {
            return { ...item, isFeaturedHero: false };
          }
          return item;
        })
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update article."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteCmsArticle(id);
      setArticles((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete article."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold text-stone-950">
            Articles Manager
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Publish or unpublish stories, pin the Lead Hero, or toggle Breaking
            News alerts in one click.
          </p>
        </div>

        <Link
          href="/admin/articles/new"
          className="self-start sm:self-auto rounded-xs bg-red-700 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600 transition-colors"
        >
          + Write New Story
        </Link>
      </div>

      {error && (
        <div className="rounded-xs border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-xs border border-stone-200 bg-white p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "published", "draft"] as StatusFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xs px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                statusFilter === tab
                  ? "bg-stone-900 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {tab === "all"
                ? `All (${articles.length})`
                : tab === "published"
                ? `Published (${
                    articles.filter(
                      (a) => (a.status ?? "published") === "published"
                    ).length
                  })`
                : `Drafts (${
                    articles.filter((a) => a.status === "draft").length
                  })`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headline, author, slug..."
            className="w-full sm:w-60 rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-900 placeholder-stone-400 focus:border-stone-900 focus:outline-none"
          />

          <select
            aria-label="Filter by desk"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-stone-700 focus:border-stone-900 focus:outline-none"
          >
            <option value="all">All Desks</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by placement"
            value={placementFilter}
            onChange={(e) =>
              setPlacementFilter(e.target.value as PlacementFilter)
            }
            className="rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase text-stone-700 focus:border-stone-900 focus:outline-none"
          >
            <option value="all">All Placements</option>
            <option value="hero">★ Lead Hero</option>
            <option value="subhero">◆ Sub-Hero</option>
            <option value="breaking">⚡ Breaking Ticker</option>
            <option value="trending">↑ Trending</option>
          </select>
        </div>
      </div>

      {/* Articles Table */}
      <div className="rounded-xs border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-5 py-3">Story</th>
                <th className="px-3 py-3">Desk</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Front-Page Toggles</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-stone-500"
                  >
                    Loading newsroom articles...
                  </td>
                </tr>
              )}

              {!loading &&
                filteredArticles.map((article) => {
                  const isPublished =
                    (article.status ?? "published") === "published";
                  const isBusy = busyId === article.id;

                  return (
                    <tr
                      key={article.id}
                      className="hover:bg-stone-50/80 transition-colors"
                    >
                      <td className="px-5 py-4 max-w-md">
                        <Link
                          href={`/admin/articles/${article.id}/edit`}
                          className="font-editorial text-base font-bold text-stone-950 hover:text-red-700 line-clamp-1"
                        >
                          {article.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-stone-500 truncate">
                          By {article.author.name} ·{" "}
                          <span className="font-mono">/{article.slug}</span>
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-xs bg-stone-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-stone-700">
                          {article.category}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          disabled={isBusy}
                          title="Click to toggle Published / Draft"
                          onClick={() =>
                            handleToggleFlag(article, {
                              status: isPublished ? "draft" : "published",
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isPublished
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isPublished ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                          />
                          {isPublished ? "Published" : "Draft"}
                        </button>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleToggleFlag(article, {
                                isFeaturedHero: !article.isFeaturedHero,
                              })
                            }
                            className={`rounded-xs border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              article.isFeaturedHero
                                ? "border-red-700 bg-red-700 text-white"
                                : "border-stone-300 bg-white text-stone-600 hover:border-stone-900"
                            }`}
                          >
                            ★ Hero
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleToggleFlag(article, {
                                isSubHero: !article.isSubHero,
                              })
                            }
                            className={`rounded-xs border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              article.isSubHero
                                ? "border-stone-900 bg-stone-900 text-white"
                                : "border-stone-300 bg-white text-stone-600 hover:border-stone-900"
                            }`}
                          >
                            ◆ Sub-Hero
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleToggleFlag(article, {
                                isBreaking: !article.isBreaking,
                              })
                            }
                            className={`rounded-xs border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              article.isBreaking
                                ? "border-amber-600 bg-amber-500 text-stone-950"
                                : "border-stone-300 bg-white text-stone-600 hover:border-stone-900"
                            }`}
                          >
                            ⚡ Breaking
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-xs text-stone-500 whitespace-nowrap">
                        {formatShortDate(article.publishedAt)}
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {confirmDeleteId === article.id ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(article.id)}
                              className="rounded bg-red-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-600 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-3">
                            <Link
                              href={`/admin/articles/${article.id}/edit`}
                              className="text-xs font-semibold text-stone-900 hover:text-red-700"
                            >
                              Edit
                            </Link>
                            {isPublished && (
                              <Link
                                href={`/article/${article.slug}`}
                                target="_blank"
                                className="text-xs text-stone-500 hover:text-stone-900"
                              >
                                View ↗
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(article.id)}
                              className="text-xs text-red-600 hover:text-red-800 cursor-pointer"
                            >
                              Delete
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}

              {!loading && filteredArticles.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-stone-500"
                  >
                    No stories match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
