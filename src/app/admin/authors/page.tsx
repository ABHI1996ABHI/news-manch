"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { deleteCmsAuthor, fetchAllCmsArticles, fetchCmsAuthors } from "@/lib/firestore-cms";
import { isFirebaseConfigured } from "@/lib/firebase";
import { Article, AuthorProfile } from "@/types/news";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { canPublish } from "@/lib/team";
import { EyeIcon, PenIcon, PlusIcon, TrashIcon } from "@/components/admin/icons";
import { Notice, PageHeader, btnDanger, btnPrimary, btnSecondary, card } from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

export default function AdminAuthorsPage() {
  const { user } = useAdminAuth();
  // Only editors and owners manage author profiles (rules enforce it).
  const mayEdit = canPublish(user?.role);
  const [authors, setAuthors] = useState<AuthorProfile[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCmsAuthors(), fetchAllCmsArticles()])
      .then(([a, b]) => {
        if (cancelled) return;
        setAuthors(a);
        setArticles(b);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Failed to load authors."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) m.set(a.author.id, (m.get(a.author.id) ?? 0) + 1);
    return m;
  }, [articles]);

  // Bylines typed directly into articles (no managed profile yet).
  const unmanaged = useMemo(() => {
    const managed = new Set(authors.map((a) => a.slug));
    const seen = new Map<string, Article["author"]>();
    for (const a of articles) if (!managed.has(a.author.id) && !seen.has(a.author.id)) seen.set(a.author.id, a.author);
    return [...seen.values()];
  }, [authors, articles]);

  const handleDelete = async (slug: string) => {
    setConfirm(null);
    setError(null);
    try {
      await deleteCmsAuthor(slug);
      setAuthors((prev) => prev.filter((a) => a.slug !== slug));
      setNotice("Author deleted. Their articles keep the byline.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete author.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Authors"
        description="Writer profiles shown on author pages and article bylines."
        actions={
          isFirebaseConfigured && mayEdit ? (
            <Link href="/admin/authors/new" className={btnPrimary}>
              <PlusIcon /> Add author
            </Link>
          ) : undefined
        }
      />

      {!isFirebaseConfigured && (
        <Notice tone="info">Author profiles are managed on the staging and live sites (they need Firebase).</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {confirm && (
        <div role="alertdialog" aria-labelledby="del-author" className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p id="del-author" className="text-sm font-semibold text-red-900">Delete this author profile?</p>
          <p className="mt-1 text-sm text-red-800">
            Their {counts.get(confirm) ?? 0} article(s) keep the current byline. The author page will keep working from those articles.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => handleDelete(confirm)} className={btnDanger}>
              <TrashIcon /> Delete
            </button>
            <button type="button" onClick={() => setConfirm(null)} className={btnSecondary}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <LogoLoader className="py-10" size="sm" label="Loading authors…" />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {authors.map((a) => (
            <li key={a.slug} className={`${card} flex flex-col p-5`}>
              <div className="flex items-center gap-3">
                <AuthorAvatar name={a.name} photoUrl={a.photoUrl} size="md" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">{a.name}</p>
                  <p className="truncate text-xs text-stone-500">{a.role || "No role set"}</p>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 flex-1 text-sm text-stone-600">{a.bio || "No bio yet."}</p>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <span className="text-xs text-stone-500">
                  {counts.get(a.slug) ?? 0} {(counts.get(a.slug) ?? 0) === 1 ? "story" : "stories"}
                </span>
                <div className="flex gap-1">
                  {mayEdit && <Link href={`/admin/authors/${a.slug}/edit`} aria-label={`Edit ${a.name}`} title="Edit" className="rounded-md p-2 text-stone-600 hover:bg-stone-100">
                    <PenIcon />
                  </Link>}
                  <Link href={`/author/${a.slug}`} target="_blank" aria-label={`View ${a.name}'s page`} title="View page" className="rounded-md p-2 text-stone-600 hover:bg-stone-100">
                    <EyeIcon />
                  </Link>
                  {mayEdit && <button type="button" onClick={() => setConfirm(a.slug)} aria-label={`Delete ${a.name}`} title="Delete" className="rounded-md p-2 text-red-600 hover:bg-red-50 cursor-pointer">
                    <TrashIcon />
                  </button>}
                </div>
              </div>
            </li>
          ))}
          {authors.length === 0 && (
            <li className={`${card} col-span-full p-8 text-center text-sm text-stone-600`}>
              No author profiles yet. Add your writers so readers can see their bio, photo and all their stories.
            </li>
          )}
        </ul>
      )}

      {!loading && unmanaged.length > 0 && isFirebaseConfigured && mayEdit && (
        <section className={`${card} p-5`}>
          <h2 className="text-base font-semibold text-ink-900">Bylines without a profile</h2>
          <p className="mt-1 text-sm text-stone-600">
            These names were typed directly into articles. Create a profile to give them a photo and social links.
          </p>
          <ul className="mt-3 divide-y divide-stone-100">
            {unmanaged.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm text-stone-800">
                  {b.name} <span className="text-stone-500">· {counts.get(b.id) ?? 0} stories</span>
                </span>
                <Link
                  href={`/admin/authors/new?from=${encodeURIComponent(b.id)}`}
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Create profile
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
