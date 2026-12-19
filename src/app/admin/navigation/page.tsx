"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "@/data/mock-news";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { ChevronIcon } from "@/components/admin/icons";
import { Notice, PageHeader, btnPrimary, btnSecondary, card } from "@/components/admin/ui";
import { fetchNavigationSettings, saveNavigationSettings } from "@/lib/firestore-cms";
import { isFirebaseConfigured } from "@/lib/firebase";
import { applyNavigation, defaultNavigation, type MenuPlacement } from "@/lib/navigation";
import type { NavigationSettings } from "@/types/news";
import { LogoLoader } from "@/components/LogoLoader";

const NAMES = new Map<string, string>(CATEGORIES.map((c) => [c.slug, c.name]));

const GROUPS: { key: MenuPlacement; title: string; hint: string }[] = [
  { key: "main", title: "Menu bar", hint: "Shown in the bar, left to right." },
  { key: "more", title: "“More” dropdown", hint: "Listed under More, top to bottom." },
  { key: "hidden", title: "Hidden from menus", hint: "Not in the menu or footer. The section page still works." },
];

/** Every known section exactly once, in saved order (new ones keep their default). */
function normalise(nav: NavigationSettings | null): NavigationSettings {
  const ordered = applyNavigation(CATEGORIES, nav);
  return {
    main: ordered.filter((c) => !c.inMoreMenu && !c.hiddenFromMenu).map((c) => c.slug),
    more: ordered.filter((c) => c.inMoreMenu && !c.hiddenFromMenu).map((c) => c.slug),
    hidden: ordered.filter((c) => c.hiddenFromMenu).map((c) => c.slug),
  };
}

const same = (a: NavigationSettings, b: NavigationSettings) =>
  GROUPS.every(({ key }) => a[key].join() === b[key].join());

export default function NavigationPage() {
  const { user } = useAdminAuth();
  const canEdit = user?.role === "owner" || user?.role === "editor";
  const [saved, setSaved] = useState<NavigationSettings | null>(null);
  const [draft, setDraft] = useState<NavigationSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const nav = normalise(await fetchNavigationSettings());
      setSaved(nav);
      setDraft(nav);
    } catch (err) {
      const fallback = normalise(null);
      setSaved(fallback);
      setDraft(fallback);
      setError(err instanceof Error ? err.message : "Couldn't load the menu.");
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: the setState calls happen after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const dirty = useMemo(() => !!draft && !!saved && !same(draft, saved), [draft, saved]);
  const isDefault = useMemo(() => !!draft && same(draft, defaultNavigation(CATEGORIES)), [draft]);

  const update = (fn: (nav: NavigationSettings) => NavigationSettings) => {
    setNotice(null);
    setDraft((prev) => (prev ? fn(prev) : prev));
  };

  const move = (group: MenuPlacement, index: number, delta: -1 | 1) =>
    update((nav) => {
      const list = [...nav[group]];
      const to = index + delta;
      if (to < 0 || to >= list.length) return nav;
      [list[index], list[to]] = [list[to], list[index]];
      return { ...nav, [group]: list };
    });

  const place = (from: MenuPlacement, slug: string, to: MenuPlacement) =>
    update((nav) =>
      from === to
        ? nav
        : { ...nav, [from]: nav[from].filter((s) => s !== slug), [to]: [...nav[to], slug] }
    );

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await saveNavigationSettings(draft);
      setSaved(draft);
      setNotice("Menu saved. The website shows the new order now.");
    } catch (err) {
      setError(
        err instanceof Error && /permission/i.test(err.message)
          ? "You don't have permission to change the menu."
          : err instanceof Error
            ? err.message
            : "Couldn't save the menu."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Navigation"
        description="Choose the order of the sections in the website menu, and which go under “More” or are hidden."
        actions={
          canEdit && (
            <>
              <button
                type="button"
                disabled={!draft || isDefault || saving}
                onClick={() => update(() => defaultNavigation(CATEGORIES))}
                className={btnSecondary}
              >
                Reset to default
              </button>
              <button
                type="button"
                disabled={!dirty || saving || !isFirebaseConfigured}
                onClick={save}
                className={btnPrimary}
              >
                {saving ? "Saving…" : "Save menu"}
              </button>
            </>
          )
        }
      />

      {!isFirebaseConfigured && (
        <Notice tone="info">Local preview: you can try arranging, but saving works only on the staging or live site.</Notice>
      )}
      {!canEdit && user && (
        <Notice tone="info">Only owners and editors can change the menu. You can look at the current order here.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}
      {dirty && !saving && <Notice tone="info">You have unsaved changes.</Notice>}

      {!draft ? (
        <LogoLoader className="py-10" size="sm" label="Loading the menu…" />
      ) : (
        <>
          <section aria-labelledby="nav-preview" className={`${card} p-4`}>
            <h2 id="nav-preview" className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">
              Preview
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md bg-[#2a2b36] px-4 py-3 text-sm font-semibold text-white">
              <span>Home</span>
              {draft.main.map((slug) => (
                <span key={slug}>{NAMES.get(slug)}</span>
              ))}
              {draft.more.length > 0 && (
                <span className="inline-flex items-center gap-1" title={draft.more.map((s) => NAMES.get(s)).join(", ")}>
                  More <ChevronIcon className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            {draft.more.length > 0 && (
              <p className="mt-2 text-xs text-stone-500">
                More: {draft.more.map((s) => NAMES.get(s)).join(" · ")}
              </p>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-3">
            {GROUPS.map(({ key, title, hint }) => (
              <section key={key} aria-labelledby={`nav-${key}`} className={`${card} flex flex-col`}>
                <div className="border-b border-stone-200 px-4 py-3">
                  <h2 id={`nav-${key}`} className="text-sm font-semibold text-stone-900">
                    {title} <span className="font-normal text-stone-500">({draft[key].length})</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
                </div>
                {draft[key].length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-stone-400">No sections here.</p>
                ) : (
                  <ol className="divide-y divide-stone-100">
                    {draft[key].map((slug, i) => {
                      const name = NAMES.get(slug) ?? slug;
                      return (
                        <li key={slug} className="flex items-center gap-2 px-3 py-2">
                          <span className="w-5 shrink-0 text-right text-xs tabular-nums text-stone-400">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-800">{name}</span>
                          {canEdit && (
                            <>
                              {key !== "hidden" && (
                                <span className="flex shrink-0">
                                  <button
                                    type="button"
                                    disabled={i === 0}
                                    onClick={() => move(key, i, -1)}
                                    aria-label={`Move ${name} up`}
                                    className="grid h-9 w-9 place-items-center rounded-md text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent"
                                  >
                                    <ChevronIcon className="h-4 w-4 rotate-180" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={i === draft[key].length - 1}
                                    onClick={() => move(key, i, 1)}
                                    aria-label={`Move ${name} down`}
                                    className="grid h-9 w-9 place-items-center rounded-md text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent"
                                  >
                                    <ChevronIcon className="h-4 w-4" />
                                  </button>
                                </span>
                              )}
                              <label className="sr-only" htmlFor={`place-${slug}`}>
                                Where to show {name}
                              </label>
                              <select
                                id={`place-${slug}`}
                                value={key}
                                onChange={(e) => place(key, slug, e.target.value as MenuPlacement)}
                                className="h-9 shrink-0 rounded-md border border-stone-300 bg-white px-2 text-xs text-stone-700 focus:border-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                              >
                                <option value="main">Menu bar</option>
                                <option value="more">More</option>
                                <option value="hidden">Hidden</option>
                              </select>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
