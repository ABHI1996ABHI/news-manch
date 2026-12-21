"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { sectionLabel, useSections } from "@/components/admin/useSections";
import {
  ArticleFlagPatch,
  deleteCmsArticle,
  duplicateCmsArticle,
  fetchAllCmsArticles,
  patchCmsArticleFlags,
} from "@/lib/firestore-cms";
import { DisplayStatus, displayStatus, featuredToClear, publishTimeMs } from "@/lib/article-schedule";
import { Article } from "@/types/news";
import { canPublish } from "@/lib/team";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import {
  BoltIcon,
  CopyIcon,
  EyeIcon,
  LayersIcon,
  PenIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  TrashIcon,
  TrendingIcon,
} from "@/components/admin/icons";
import {
  Notice,
  PageHeader,
  StatusBadge,
  btnDanger,
  btnPrimary,
  btnSecondary,
  card,
  inputBase,
  relativeTime,
} from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

type StatusTab = "all" | DisplayStatus;
type Placement = "all" | "hero" | "subhero" | "breaking" | "trending";
type SortKey = "newest" | "oldest" | "updated" | "title";

const PAGE_SIZE = 20;

const PLACEMENTS = [
  { key: "isFeaturedHero", label: "Featured (home page carousel)", Icon: StarIcon, on: "bg-brand-600 text-white border-brand-600" },
  { key: "isSubHero", label: "Side story", Icon: LayersIcon, on: "bg-ink-900 text-white border-ink-900" },
  { key: "isBreaking", label: "Breaking ticker", Icon: BoltIcon, on: "bg-red-700 text-white border-red-700" },
  { key: "isTrending", label: "Trending", Icon: TrendingIcon, on: "bg-sky-700 text-white border-sky-700" },
] as const;

export default function AdminArticlesPage() {
  const { user } = useAdminAuth();
  const sections = useSections();
  const categoryName = (slug: string) => sectionLabel(sections, slug);
  // Writers only edit drafts; publishing, deleting and live placements are
  // for editors and owners (the Firestore rules enforce the same).
  const mayPublish = canPublish(user?.role);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<StatusTab>("all");
  const [category, setCategory] = useState("all");
  const [placement, setPlacement] = useState<Placement>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);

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

  const counts = useMemo(() => {
    const c = { all: articles.length, live: 0, scheduled: 0, draft: 0 };
    for (const a of articles) c[displayStatus(a, now)]++;
    return c;
  }, [articles, now]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = articles.filter((a) => {
      if (tab !== "all" && displayStatus(a, now) !== tab) return false;
      if (category !== "all" && a.category !== category) return false;
      if (placement === "hero" && !a.isFeaturedHero) return false;
      if (placement === "subhero" && !a.isSubHero) return false;
      if (placement === "breaking" && !a.isBreaking) return false;
      if (placement === "trending" && !a.isTrending) return false;
      if (q && !`${a.title} ${a.subtitle} ${a.slug} ${a.author.name} ${a.tags.join(" ")}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const edited = (a: Article) => Date.parse(a.updatedAt ?? a.publishedAt);
    const sorters: Record<SortKey, (a: Article, b: Article) => number> = {
      newest: (a, b) => publishTimeMs(b) - publishTimeMs(a),
      oldest: (a, b) => publishTimeMs(a) - publishTimeMs(b),
      updated: (a, b) => edited(b) - edited(a),
      title: (a, b) => a.title.localeCompare(b.title),
    };
    return list.sort(sorters[sort]);
  }, [articles, query, tab, category, placement, sort, now]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const allOnPageSelected = pageItems.length > 0 && pageItems.every((a) => selected.has(a.id));

  const resetPaging = () => {
    setPage(1);
    setSelected(new Set());
  };

  const markBusy = (ids: string[], on: boolean) =>
    setBusy((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const applyPatch = async (article: Article, patch: ArticleFlagPatch) => {
    const applied = await patchCmsArticleFlags(article.id, patch, article);
    setArticles((prev) => {
      // At most MAX_FEATURED featured stories; the oldest drop off.
      const clear = new Set(applied.isFeaturedHero ? featuredToClear(prev, article.id) : []);
      return prev.map((item) => {
        if (item.id === article.id) return { ...item, ...applied };
        return clear.has(item.id) ? { ...item, isFeaturedHero: false } : item;
      });
    });
  };

  const runOn = async (ids: string[], action: (a: Article) => Promise<void>, doneMessage: string) => {
    setError(null);
    setNotice(null);
    markBusy(ids, true);
    let failed = 0;
    for (const id of ids) {
      const article = articles.find((a) => a.id === id);
      if (!article) continue;
      try {
        await action(article);
      } catch (err) {
        failed++;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    }
    markBusy(ids, false);
    setNow(() => Date.now());
    if (failed === 0 && ids.length > 1) setNotice(doneMessage);
  };

  const togglePublish = (a: Article) =>
    runOn([a.id], (x) => applyPatch(x, { status: (x.status ?? "published") === "published" ? "draft" : "published" }), "");

  const bulkPublish = (status: "published" | "draft") =>
    runOn(
      [...selected],
      (x) => ((x.status ?? "published") === status ? Promise.resolve() : applyPatch(x, { status })),
      `${selected.size} articles ${status === "published" ? "published" : "moved to drafts"}.`
    ).then(() => setSelected(new Set()));

  const doDelete = async (ids: string[]) => {
    setConfirmDelete(null);
    await runOn(
      ids,
      async (x) => {
        await deleteCmsArticle(x.id);
        setArticles((prev) => prev.filter((item) => item.id !== x.id));
      },
      `${ids.length} articles deleted.`
    );
    setSelected(new Set());
  };

  const duplicate = (a: Article) =>
    runOn(
      [a.id],
      async (x) => {
        const copy = await duplicateCmsArticle(x, articles.map((item) => item.slug));
        setArticles((prev) => [copy, ...prev]);
        setNotice(`Draft copy created: “${copy.title}”.`);
      },
      ""
    );

  const tabs: { key: StatusTab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "live", label: "Live" },
    { key: "scheduled", label: "Scheduled" },
    { key: "draft", label: "Drafts" },
  ];

  return (
    // Desktop: the page fills the window; header, filters and bulk bar stay
    // put and only the story table scrolls. Phones scroll normally.
    <div className="flex flex-col gap-5 lg:h-[calc(100dvh-var(--admin-header-h,3.4375rem)-4rem)]">
      <PageHeader
        title="Articles"
        description="Publish, schedule, pin to the home page, or tidy up in bulk."
        actions={
          <Link href="/admin/articles/new" className={btnPrimary}>
            <PlusIcon /> Write a story
          </Link>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}

      <div className={`${card} shrink-0 space-y-3 p-3`}>
        <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-1">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              type="button"
              onClick={() => {
                setTab(key);
                resetPaging();
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                tab === key ? "bg-ink-900 text-white" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {label} <span className="ml-1 tabular-nums opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_auto_auto_auto]">
          <label className="relative">
            <span className="sr-only">Search articles</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPaging();
              }}
              placeholder="Search headline, author, tag, slug…"
              className={`${inputBase} pl-9`}
            />
          </label>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              resetPaging();
            }}
            className={inputBase}
          >
            <option value="all">All categories</option>
            {sections.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Placement"
            value={placement}
            onChange={(e) => {
              setPlacement(e.target.value as Placement);
              resetPaging();
            }}
            className={inputBase}
          >
            <option value="all">All placements</option>
            <option value="hero">Lead story</option>
            <option value="subhero">Side stories</option>
            <option value="breaking">Breaking ticker</option>
            <option value="trending">Trending</option>
          </select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={inputBase}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="updated">Recently edited</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="sticky top-[var(--admin-header-h,4rem)] z-10 flex shrink-0 flex-wrap items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-4 py-2.5 text-sm text-white shadow-lg">
          <span className="font-semibold">{selected.size} selected</span>
          {mayPublish && (<>
          <span className="mx-1 h-4 w-px bg-ink-600" />
          <button type="button" onClick={() => bulkPublish("published")} className="rounded-md px-2.5 py-1 font-medium hover:bg-ink-800 cursor-pointer">
            Publish
          </button>
          <button type="button" onClick={() => bulkPublish("draft")} className="rounded-md px-2.5 py-1 font-medium hover:bg-ink-800 cursor-pointer">
            Move to drafts
          </button>
          <button type="button" onClick={() => setConfirmDelete([...selected])} className="rounded-md px-2.5 py-1 font-medium text-red-300 hover:bg-ink-800 cursor-pointer">
            Delete
          </button>
          </>)}
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto rounded-md px-2.5 py-1 text-stone-300 hover:bg-ink-800 cursor-pointer">
            Clear selection
          </button>
        </div>
      )}

      {confirmDelete && (
        <div role="alertdialog" aria-labelledby="confirm-title" className="shrink-0 rounded-lg border border-red-200 bg-red-50 p-4">
          <p id="confirm-title" className="text-sm font-semibold text-red-900">
            Delete {confirmDelete.length === 1 ? "this article" : `${confirmDelete.length} articles`} permanently?
          </p>
          <p className="mt-1 text-sm text-red-800">This can&apos;t be undone. Readers will get a 404 page.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => doDelete(confirmDelete)} className={btnDanger}>
              <TrashIcon /> Delete
            </button>
            <button type="button" onClick={() => setConfirmDelete(null)} className={btnSecondary}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className={`${card} flex min-h-0 flex-col overflow-hidden lg:flex-1`}>
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-[1] bg-stone-50 text-xs shadow-[inset_0_-1px_0_var(--color-stone-200)] font-semibold text-stone-600">
              <tr>
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allOnPageSelected}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        for (const a of pageItems) {
                          if (allOnPageSelected) next.delete(a.id);
                          else next.add(a.id);
                        }
                        return next;
                      })
                    }
                    className="h-4 w-4 accent-brand-600 cursor-pointer"
                  />
                </th>
                <th scope="col" className="px-3 py-3">Story</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-3 py-3">Home page</th>
                <th scope="col" className="px-3 py-3">Publish time</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-12">
                    <LogoLoader size="sm" label="Loading stories…" />
                  </td>
                </tr>
              )}

              {!loading &&
                pageItems.map((a) => {
                  const status = displayStatus(a, now);
                  const isBusy = busy.has(a.id);
                  const when = publishTimeMs(a);
                  return (
                    <tr key={a.id} className={`transition-colors hover:bg-stone-50 ${selected.has(a.id) ? "bg-brand-50/60" : ""}`}>
                      <td className="px-4 py-3 align-top">
                        <input
                          type="checkbox"
                          aria-label={`Select ${a.title}`}
                          checked={selected.has(a.id)}
                          onChange={() =>
                            setSelected((prev) => {
                              const next = new Set(prev);
                              if (next.has(a.id)) next.delete(a.id);
                              else next.add(a.id);
                              return next;
                            })
                          }
                          className="mt-1 h-4 w-4 accent-brand-600 cursor-pointer"
                        />
                      </td>
                      <td className="max-w-md px-3 py-3">
                        <Link href={`/admin/articles/${a.id}/edit`} className="line-clamp-2 font-semibold text-stone-900 hover:text-brand-700">
                          {a.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-stone-500">
                          <span className="font-medium text-stone-600">{categoryName(a.category)}</span> · {a.author.name} ·{" "}
                          <span className="font-mono">/{a.slug}</span>
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          disabled={isBusy || !mayPublish}
                          onClick={() => togglePublish(a)}
                          title={!mayPublish ? undefined : status === "draft" ? "Publish now" : "Move to drafts"}
                          className="rounded-full transition-opacity enabled:hover:opacity-80 enabled:cursor-pointer disabled:cursor-default"
                        >
                          <StatusBadge status={status} />
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          {PLACEMENTS.map(({ key, label, Icon, on }) => {
                            const active = Boolean(a[key]);
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={isBusy || (!mayPublish && status !== "draft")}
                                aria-pressed={active}
                                aria-label={label}
                                title={label}
                                onClick={() => runOn([a.id], (x) => applyPatch(x, { [key]: !x[key] }), "")}
                                className={`rounded-md border p-1.5 transition-colors disabled:opacity-50 cursor-pointer ${
                                  active ? on : "border-stone-200 bg-white text-stone-400 hover:border-stone-400 hover:text-stone-700"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-stone-600">
                        <span title={`${new Date(when).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST`}>
                          {status === "scheduled" ? (
                            <span className="font-semibold text-sky-800">{relativeTime(when, now)}</span>
                          ) : (
                            new Date(when).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" })
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link href={`/admin/articles/${a.id}/edit`} title="Edit" aria-label={`Edit ${a.title}`} className="rounded-md p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900">
                            <PenIcon />
                          </Link>
                          {status === "live" && (
                            <Link href={`/article/${a.slug}`} target="_blank" title="View on site" aria-label={`View ${a.title} on site`} className="rounded-md p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900">
                              <EyeIcon />
                            </Link>
                          )}
                          <button type="button" disabled={isBusy} onClick={() => duplicate(a)} title="Duplicate as draft" aria-label={`Duplicate ${a.title}`} className="rounded-md p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50 cursor-pointer">
                            <CopyIcon />
                          </button>
                          {mayPublish && <button type="button" disabled={isBusy} onClick={() => setConfirmDelete([a.id])} title="Delete" aria-label={`Delete ${a.title}`} className="rounded-md p-2 text-red-600 hover:bg-red-50 hover:text-red-800 disabled:opacity-50 cursor-pointer">
                            <TrashIcon />
                          </button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-stone-500">
                    {articles.length === 0 ? "No articles yet. Write your first story." : "No articles match these filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > PAGE_SIZE && (
          <div className="flex shrink-0 items-center justify-between border-t border-stone-200 px-4 py-3 text-sm text-stone-600">
            <span>
              {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className={btnSecondary}>
                Previous
              </button>
              <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} className={btnSecondary}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
