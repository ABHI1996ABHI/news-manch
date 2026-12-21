"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "@/data/mock-news";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { ChevronIcon, ExternalIcon, PenIcon, PlusIcon, TrashIcon } from "@/components/admin/icons";
import { Notice, PageHeader, btnPrimary, btnSecondary, card, inputBase } from "@/components/admin/ui";
import { fetchAllCmsArticles, fetchCmsGalleries, fetchNavigationSettings, saveNavigationSettings } from "@/lib/firestore-cms";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  LINK_PREFIX,
  NAV_LIMITS,
  allSections,
  applyNavigation,
  cleanMenuUrl,
  defaultNavigation,
  isBuiltInSection,
  isValidSectionSlug,
  linkItems,
  type MenuPlacement,
} from "@/lib/navigation";
import { slugifyHeadline } from "@/lib/sanitize-html";
import type { Category, CustomSection, MenuLink, NavigationSettings } from "@/types/news";
import { LogoLoader } from "@/components/LogoLoader";

const GROUPS: { key: MenuPlacement; title: string; hint: string }[] = [
  { key: "main", title: "Menu bar", hint: "Shown in the bar, left to right." },
  { key: "more", title: "“More” dropdown", hint: "Listed under More, top to bottom." },
  { key: "hidden", title: "Hidden from menus", hint: "Not in the menu or footer. The page still works." },
];

type Draft = Required<Pick<NavigationSettings, "main" | "more" | "hidden" | "sections" | "links">>;

/** Every section and link exactly once, in saved order (new ones keep their default). */
function normalise(nav: NavigationSettings | null): Draft {
  const items = applyNavigation([...allSections(nav), ...linkItems(nav)], nav);
  return {
    main: items.filter((c) => !c.inMoreMenu && !c.hiddenFromMenu).map((c) => c.slug),
    more: items.filter((c) => c.inMoreMenu && !c.hiddenFromMenu).map((c) => c.slug),
    hidden: items.filter((c) => c.hiddenFromMenu).map((c) => c.slug),
    sections: nav?.sections ?? {},
    links: nav?.links ?? {},
  };
}

const same = (a: Draft, b: Draft) =>
  GROUPS.every(({ key }) => a[key].join() === b[key].join()) &&
  JSON.stringify(a.sections) === JSON.stringify(b.sections) &&
  JSON.stringify(a.links) === JSON.stringify(b.links);

/** Built-in default order; custom sections and links go at the end of the menu bar. */
function resetOrder(d: Draft): Draft {
  const base = defaultNavigation(CATEGORIES);
  const custom = [...Object.keys(d.sections), ...Object.keys(d.links)];
  return { ...d, main: [...base.main, ...custom], more: base.more, hidden: [] };
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}

type Editing =
  | { kind: "section"; slug: string | null; name: string; address: string; addressEdited: boolean; description: string }
  | { kind: "link"; id: string | null; label: string; url: string };

const smallLabel = "block text-xs font-medium text-stone-600";
const iconButton = "grid h-9 w-9 place-items-center rounded-md hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer";

export default function NavigationPage() {
  const { user } = useAdminAuth();
  const canEdit = user?.role === "owner" || user?.role === "editor";
  const [saved, setSaved] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [checking, setChecking] = useState<string | null>(null);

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

  const items = useMemo(() => {
    const map = new Map<string, Category>();
    if (draft) for (const c of [...allSections(draft), ...linkItems(draft)]) map.set(c.slug, c);
    return map;
  }, [draft]);
  const nameOf = (slug: string) => items.get(slug)?.name ?? slug;

  const dirty = useMemo(() => !!draft && !!saved && !same(draft, saved), [draft, saved]);
  const isDefaultOrder = useMemo(() => !!draft && same(draft, resetOrder(draft)), [draft]);

  const update = (fn: (nav: Draft) => Draft) => {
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
      from === to ? nav : { ...nav, [from]: nav[from].filter((s) => s !== slug), [to]: [...nav[to], slug] }
    );

  const without = (nav: Draft, slug: string): Draft => ({
    ...nav,
    main: nav.main.filter((s) => s !== slug),
    more: nav.more.filter((s) => s !== slug),
    hidden: nav.hidden.filter((s) => s !== slug),
  });

  // ---- add / edit ----------------------------------------------------------

  const startSection = (slug?: string) => {
    setFormError(null);
    const s = slug ? draft?.sections[slug] : undefined;
    setEditing({
      kind: "section",
      slug: slug ?? null,
      name: s?.name ?? "",
      address: slug ?? "",
      addressEdited: Boolean(slug),
      description: s?.description ?? "",
    });
  };

  const startLink = (id?: string) => {
    setFormError(null);
    const l = id ? draft?.links[id] : undefined;
    setEditing({ kind: "link", id: id ?? null, label: l?.label ?? "", url: l?.url ?? "" });
  };

  const applyForm = () => {
    if (!draft || !editing) return;
    setFormError(null);
    if (editing.kind === "section") {
      const name = editing.name.trim();
      const slug = editing.slug ?? editing.address;
      if (!name) return setFormError("Please give the section a name.");
      if (!editing.slug) {
        if (isBuiltInSection(slug) || draft.sections[slug]) {
          return setFormError(`The address /category/${slug} is already used. Pick another.`);
        }
        if (!isValidSectionSlug(slug)) {
          return setFormError(
            "Set the web address using English letters, numbers and hyphens (e.g. ipl-2027). Hindi names need this typed in."
          );
        }
        if (Object.keys(draft.sections).length >= NAV_LIMITS.sections) {
          return setFormError(`You can add up to ${NAV_LIMITS.sections} sections.`);
        }
      }
      const section: CustomSection = {
        name: name.slice(0, NAV_LIMITS.name),
        description: editing.description.trim().slice(0, NAV_LIMITS.description),
      };
      update((nav) => ({
        ...nav,
        sections: { ...nav.sections, [slug]: section },
        main: editing.slug ? nav.main : [...nav.main, slug],
      }));
      setNotice(
        editing.slug
          ? `Updated “${section.name}”. Press “Save menu” to publish it.`
          : `Added “${section.name}” to the menu bar. Press “Save menu” to publish it.`
      );
    } else {
      const label = editing.label.trim();
      const url = cleanMenuUrl(editing.url);
      if (!label) return setFormError("Please give the link a name.");
      if (!url) return setFormError("Use a page on this site starting with / (e.g. /gallery) or a full https:// address.");
      if (!editing.id && Object.keys(draft.links).length >= NAV_LIMITS.links) {
        return setFormError(`You can add up to ${NAV_LIMITS.links} links.`);
      }
      const id = editing.id ?? `${LINK_PREFIX}${Date.now().toString(36)}`;
      const link: MenuLink = { label: label.slice(0, NAV_LIMITS.name), url };
      update((nav) => ({
        ...nav,
        links: { ...nav.links, [id]: link },
        main: editing.id ? nav.main : [...nav.main, id],
      }));
      setNotice(
        editing.id
          ? `Updated “${link.label}”. Press “Save menu” to publish it.`
          : `Added “${link.label}” to the menu bar. Press “Save menu” to publish it.`
      );
    }
    setEditing(null);
  };

  const removeItem = async (slug: string) => {
    if (!draft) return;
    setError(null);
    if (slug in draft.links) {
      update((nav) => ({ ...without(nav, slug), links: withoutKey(nav.links, slug) }));
      setNotice(`Removed “${nameOf(slug)}”. Press “Save menu” to publish it.`);
      return;
    }
    // A section that still holds stories or galleries can't go (their pages would break).
    setChecking(slug);
    try {
      const [articles, galleries] = await Promise.all([fetchAllCmsArticles(), fetchCmsGalleries()]);
      const stories = articles.filter((a) => a.category === slug).length;
      const albums = galleries.filter((g) => g.category === slug).length;
      if (stories + albums > 0) {
        const parts = [
          stories ? `${stories} ${stories === 1 ? "story" : "stories"}` : "",
          albums ? `${albums} ${albums === 1 ? "gallery" : "galleries"}` : "",
        ].filter(Boolean);
        setError(`“${nameOf(slug)}” still has ${parts.join(" and ")}. Move them to another section first, or hide the section instead.`);
        return;
      }
      update((nav) => ({ ...without(nav, slug), sections: withoutKey(nav.sections, slug) }));
      setNotice(`Removed “${nameOf(slug)}”. Press “Save menu” to publish it.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check the section's stories.");
    } finally {
      setChecking(null);
    }
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await saveNavigationSettings(draft);
      setSaved(draft);
      setNotice("Menu saved. The website shows the new menu now.");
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

  const editingKey = editing ? (editing.kind === "section" ? editing.slug : editing.id) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Navigation"
        description="Add sections and links, choose their order in the website menu, and which go under “More” or are hidden."
        actions={
          canEdit && (
            <>
              <button
                type="button"
                disabled={!draft || isDefaultOrder || saving}
                onClick={() => update(resetOrder)}
                className={btnSecondary}
              >
                Reset order
              </button>
              <button type="button" disabled={!dirty || saving} onClick={save} className={btnPrimary}>
                {saving ? "Saving…" : "Save menu"}
              </button>
            </>
          )
        }
      />

      {!isFirebaseConfigured && <Notice tone="info">Local preview: the menu saves to a file on this computer.</Notice>}
      {!canEdit && user && (
        <Notice tone="info">Only owners and editors can change the menu. You can look at the current menu here.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}
      {dirty && !saving && (
        <Notice tone="info">You have unsaved changes. Press “Save menu” to put them on the website.</Notice>
      )}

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
                <span key={slug}>{nameOf(slug)}</span>
              ))}
              {draft.more.length > 0 && (
                <span className="inline-flex items-center gap-1" title={draft.more.map(nameOf).join(", ")}>
                  More <ChevronIcon className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            {draft.more.length > 0 && (
              <p className="mt-2 text-xs text-stone-500">More: {draft.more.map(nameOf).join(" · ")}</p>
            )}
          </section>

          {canEdit && (
            <section aria-labelledby="nav-add" className={`${card} p-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="nav-add" className="text-sm font-semibold text-stone-900">Add to the menu</h2>
                  <p className="mt-0.5 max-w-2xl text-xs text-stone-500">
                    A <strong>section</strong> gets its own page and can be chosen for stories and galleries. A{" "}
                    <strong>link</strong> goes to any page, like /gallery, or to another website.
                  </p>
                </div>
                {!editing && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startSection()} className={btnSecondary}>
                      <PlusIcon /> New section
                    </button>
                    <button type="button" onClick={() => startLink()} className={btnSecondary}>
                      <PlusIcon /> New link
                    </button>
                  </div>
                )}
              </div>

              {editing && (
                <form
                  className="mt-4 space-y-3 rounded-md border border-stone-200 bg-stone-50 p-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyForm();
                  }}
                >
                  <h3 className="text-sm font-semibold text-stone-900">
                    {editing.kind === "section"
                      ? editingKey ? "Edit section" : "New section"
                      : editingKey ? "Edit link" : "New link"}
                  </h3>
                  {formError && <Notice tone="error">{formError}</Notice>}

                  {editing.kind === "section" ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label htmlFor="sec-name" className={smallLabel}>Name (shown in the menu)</label>
                        <input
                          id="sec-name"
                          autoFocus
                          value={editing.name}
                          maxLength={NAV_LIMITS.name}
                          onChange={(e) => {
                            const name = e.target.value;
                            setEditing((prev) =>
                              prev?.kind === "section"
                                ? {
                                    ...prev,
                                    name,
                                    address: prev.addressEdited ? prev.address : slugifyHeadline(name).slice(0, NAV_LIMITS.slug),
                                  }
                                : prev
                            );
                          }}
                          placeholder="e.g. IPL 2027 / चुनाव"
                          className={`${inputBase} mt-1`}
                        />
                      </div>
                      <div>
                        <label htmlFor="sec-address" className={smallLabel}>Web address</label>
                        <div className="mt-1 flex items-center rounded-md border border-stone-300 bg-white pl-3 text-sm">
                          <span className="text-stone-500">/category/</span>
                          <input
                            id="sec-address"
                            value={editing.slug ?? editing.address}
                            disabled={Boolean(editing.slug)}
                            maxLength={NAV_LIMITS.slug}
                            onChange={(e) => {
                              const address = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                              setEditing((prev) => (prev?.kind === "section" ? { ...prev, address, addressEdited: true } : prev));
                            }}
                            placeholder="ipl-2027"
                            className="w-full bg-transparent px-1 py-2 font-mono text-stone-900 focus:outline-none disabled:text-stone-500"
                          />
                        </div>
                        <p className="mt-1 text-xs text-stone-500">
                          {editing.slug ? "Can't change after adding (links would break)." : "English letters, numbers and hyphens."}
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <label htmlFor="sec-desc" className={smallLabel}>
                          Description (top of the section page and in search results)
                        </label>
                        <textarea
                          id="sec-desc"
                          rows={2}
                          value={editing.description}
                          maxLength={NAV_LIMITS.description}
                          onChange={(e) => {
                            const description = e.target.value;
                            setEditing((prev) => (prev?.kind === "section" ? { ...prev, description } : prev));
                          }}
                          placeholder="e.g. Matches, auctions and every big moment of IPL 2027."
                          className={`${inputBase} mt-1`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label htmlFor="link-label" className={smallLabel}>Name (shown in the menu)</label>
                        <input
                          id="link-label"
                          autoFocus
                          value={editing.label}
                          maxLength={NAV_LIMITS.name}
                          onChange={(e) => {
                            const label = e.target.value;
                            setEditing((prev) => (prev?.kind === "link" ? { ...prev, label } : prev));
                          }}
                          placeholder="e.g. Photos"
                          className={`${inputBase} mt-1`}
                        />
                      </div>
                      <div>
                        <label htmlFor="link-url" className={smallLabel}>Goes to</label>
                        <input
                          id="link-url"
                          value={editing.url}
                          maxLength={NAV_LIMITS.url}
                          onChange={(e) => {
                            const url = e.target.value;
                            setEditing((prev) => (prev?.kind === "link" ? { ...prev, url } : prev));
                          }}
                          placeholder="/gallery  or  https://www.youtube.com/@yourchannel"
                          className={`${inputBase} mt-1 font-mono`}
                        />
                        <p className="mt-1 text-xs text-stone-500">Other websites open in a new tab.</p>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button type="submit" className={btnPrimary}>
                      {editingKey ? "Update" : "Add to menu"}
                    </button>
                    <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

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
                  <p className="px-4 py-6 text-center text-sm text-stone-400">Nothing here.</p>
                ) : (
                  <ol className="divide-y divide-stone-100">
                    {draft[key].map((slug, i) => {
                      const item = items.get(slug);
                      const name = nameOf(slug);
                      const isLink = Boolean(item?.href);
                      return (
                        <li key={slug} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2">
                          <span className="w-5 shrink-0 text-right text-xs tabular-nums text-stone-400">{i + 1}</span>
                          {/* Added items have more buttons: let them wrap under the name. */}
                          <span className={`flex flex-1 items-center gap-1.5 ${item?.custom ? "min-w-36" : "min-w-0"}`}>
                            <span className="truncate text-sm font-medium text-stone-800">{name}</span>
                            {item?.custom && (
                              <span
                                className={`inline-flex shrink-0 items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                  isLink ? "bg-sky-50 text-sky-800" : "bg-emerald-50 text-emerald-800"
                                }`}
                                title={isLink ? item.href : `/category/${slug}`}
                              >
                                {isLink ? "Link" : "Added"}
                                {item.external && <ExternalIcon className="h-3 w-3" />}
                              </span>
                            )}
                          </span>
                          {canEdit && (
                            <span className="ml-auto flex shrink-0 items-center">
                              {key !== "hidden" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={i === 0}
                                    onClick={() => move(key, i, -1)}
                                    aria-label={`Move ${name} up`}
                                    className={`${iconButton} text-stone-600`}
                                  >
                                    <ChevronIcon className="h-4 w-4 rotate-180" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={i === draft[key].length - 1}
                                    onClick={() => move(key, i, 1)}
                                    aria-label={`Move ${name} down`}
                                    className={`${iconButton} text-stone-600`}
                                  >
                                    <ChevronIcon className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                              {item?.custom && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => (isLink ? startLink(slug) : startSection(slug))}
                                    aria-label={`Edit ${name}`}
                                    title="Edit"
                                    className={`${iconButton} text-stone-600`}
                                  >
                                    <PenIcon />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={checking === slug}
                                    onClick={() => removeItem(slug)}
                                    aria-label={`Remove ${name}`}
                                    title="Remove"
                                    className={`${iconButton} text-red-600 hover:bg-red-50`}
                                  >
                                    <TrashIcon />
                                  </button>
                                </>
                              )}
                              <label className="sr-only" htmlFor={`place-${slug}`}>
                                Where to show {name}
                              </label>
                              <select
                                id={`place-${slug}`}
                                value={key}
                                onChange={(e) => place(key, slug, e.target.value as MenuPlacement)}
                                className="ml-1 h-9 shrink-0 rounded-md border border-stone-300 bg-white px-2 text-xs text-stone-700 focus:border-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                              >
                                <option value="main">Menu bar</option>
                                <option value="more">More</option>
                                <option value="hidden">Hidden</option>
                              </select>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            ))}
          </div>

          <p className="text-xs text-stone-500">
            {Object.keys(draft.sections).length} of {NAV_LIMITS.sections} added sections ·{" "}
            {Object.keys(draft.links).length} of {NAV_LIMITS.links} links
          </p>
        </>
      )}
    </div>
  );
}
