"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { deleteCmsGallery, fetchCmsGalleries } from "@/lib/firestore-cms";
import { galleryPath } from "@/lib/galleries";
import { formatShortDate } from "@/lib/format";
import { canPublish } from "@/lib/team";
import { Gallery } from "@/types/news";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { EyeIcon, PenIcon, PlusIcon, TrashIcon } from "@/components/admin/icons";
import { Notice, PageHeader, StatusBadge, btnDanger, btnPrimary, btnSecondary, card } from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

function GalleriesList() {
  const { user } = useAdminAuth();
  const mayPublish = canPublish(user?.role);
  const router = useRouter();
  const saved = useSearchParams().get("saved");
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Derived, not stored: Next.js keeps this page alive between visits, so
  // state set on first mount wouldn't see a later ?saved=.
  const savedNotice =
    saved === "published" ? "Gallery published. It is live on the site." : saved === "draft" ? "Draft saved." : null;
  const [deleteNotice, setNotice] = useState<string | null>(null);
  const notice = saved ? savedNotice : deleteNotice;
  const [confirm, setConfirm] = useState<Gallery | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCmsGalleries()
      .then((list) => !cancelled && setGalleries(list))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Failed to load galleries."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (gallery: Gallery) => {
    setConfirm(null);
    setError(null);
    try {
      await deleteCmsGallery(gallery.id);
      setGalleries((prev) => prev.filter((g) => g.id !== gallery.id));
      setNotice(`Deleted "${gallery.title}".`);
      router.replace("/admin/galleries");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete the gallery.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Galleries"
        description="Photo galleries and catalogues, shown at /gallery on the site."
        actions={
          <Link href="/admin/galleries/new" className={btnPrimary}>
            <PlusIcon /> New gallery
          </Link>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}

      {confirm && (
        <div role="alertdialog" aria-labelledby="del-gallery" className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p id="del-gallery" className="text-sm font-semibold text-red-900">Delete &ldquo;{confirm.title}&rdquo;?</p>
          <p className="mt-1 text-sm text-red-800">
            It is removed from the site straight away. This can&apos;t be undone.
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
        <LogoLoader className="py-10" size="sm" label="Loading galleries…" />
      ) : galleries.length === 0 ? (
        <div className={`${card} p-10 text-center`}>
          <p className="font-semibold text-ink-900">No galleries yet</p>
          <p className="mt-1 text-sm text-stone-600">
            Put together a set of photos (an event, a launch, a product catalogue) with a caption for each.
          </p>
          <Link href="/admin/galleries/new" className={`${btnPrimary} mt-4`}>
            <PlusIcon /> Create the first gallery
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {galleries.map((g) => {
            const live = g.status === "published";
            const cover = g.photos[0]?.url;
            const mayEdit = mayPublish || !live;
            return (
              <li key={g.id} className={`${card} flex flex-col overflow-hidden`}>
                <div className="relative aspect-16/9 bg-stone-100">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                    <img src={cover} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-stone-400">No photos yet</span>
                  )}
                  <span className="absolute bottom-2 right-2 rounded-sm bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
                    {g.photos.length} {g.photos.length === 1 ? "photo" : "photos"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={live ? "live" : "draft"} />
                    <span className="text-xs text-stone-500">
                      {live ? formatShortDate(g.publishedAt) : `Edited ${formatShortDate(g.updatedAt ?? g.publishedAt)}`}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 flex-1 font-semibold text-ink-900">{g.title}</p>
                  <div className="mt-3 flex justify-end gap-1 border-t border-stone-100 pt-3">
                    {mayEdit && (
                      <Link href={`/admin/galleries/${encodeURIComponent(g.id)}/edit`} aria-label={`Edit ${g.title}`} title="Edit" className="rounded-md p-2 text-stone-600 hover:bg-stone-100">
                        <PenIcon />
                      </Link>
                    )}
                    {live && (
                      <Link href={galleryPath(g)} target="_blank" aria-label={`View ${g.title} on the site`} title="View on site" className="rounded-md p-2 text-stone-600 hover:bg-stone-100">
                        <EyeIcon />
                      </Link>
                    )}
                    {mayPublish && (
                      <button type="button" onClick={() => setConfirm(g)} aria-label={`Delete ${g.title}`} title="Delete" className="rounded-md p-2 text-red-600 hover:bg-red-50 cursor-pointer">
                        <TrashIcon />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function AdminGalleriesPage() {
  return (
    <Suspense fallback={<LogoLoader className="py-10" size="sm" />}>
      <GalleriesList />
    </Suspense>
  );
}
