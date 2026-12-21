"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveCmsGallery } from "@/lib/firestore-cms";
import { useSections } from "@/components/admin/useSections";
import { isImageUploadAvailable } from "@/lib/firebase";
import { ACCEPT_ATTR, uploadArticleImage } from "@/lib/image-upload";
import { GALLERY_LIMITS, GALLERY_SLUG_PATTERN, galleryInputError, galleryPath, isSafeImageUrl } from "@/lib/galleries";
import { slugifyHeadline } from "@/lib/sanitize-html";
import { canPublish } from "@/lib/team";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { ArrowDownIcon, ArrowUpIcon, StarIcon, TrashIcon } from "@/components/admin/icons";
import { Notice, btnPrimary, btnSecondary, card, inputBase } from "@/components/admin/ui";
import type { ArticleStatus, Gallery, GalleryInput, GalleryPhoto } from "@/types/news";

const label = "block text-sm font-medium text-stone-700";

interface GalleryFormProps {
  /** Missing for a new gallery. */
  existing?: Gallery;
}

/** Photos in the editor carry a stable key so React keeps inputs in place when reordering. */
type EditorPhoto = GalleryPhoto & { key: string };
let nextKey = 0;
const withKey = (p: GalleryPhoto): EditorPhoto => ({ ...p, key: `p${nextKey++}` });

export function GalleryForm({ existing }: GalleryFormProps) {
  const router = useRouter();
  const { user } = useAdminAuth();
  const sections = useSections();
  const mayPublish = canPublish(user?.role);
  // Writers can't change a live gallery (an editor has to unpublish it first).
  const readOnly = !mayPublish && existing?.status === "published";

  const [title, setTitle] = useState(existing?.title ?? "");
  const [slug, setSlug] = useState(existing?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(existing));
  const [description, setDescription] = useState(existing?.description ?? "");
  const [category, setCategory] = useState<string>(existing?.category ?? "");
  const [photos, setPhotos] = useState<EditorPhoto[]>(() => (existing?.photos ?? []).map(withKey));
  const [linkUrl, setLinkUrl] = useState("");
  const [upload, setUpload] = useState<{ done: number; total: number; percent: number } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState<ArticleStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onTitle = (value: string) => {
    setTitle(value);
    if (!slugEdited) setSlug(slugifyHeadline(value).slice(0, GALLERY_LIMITS.slug));
  };

  const room = GALLERY_LIMITS.photos - photos.length;

  const addFiles = async (files: FileList | File[] | null | undefined) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0 || upload) return;
    const accepted = list.slice(0, Math.max(0, room));
    const errors: string[] = [];
    if (list.length > accepted.length) errors.push(`Only ${GALLERY_LIMITS.photos} photos fit in one gallery; ${list.length - accepted.length} were skipped.`);
    setUploadErrors([]);
    // One at a time: steady progress and no burst of large uploads.
    for (let i = 0; i < accepted.length; i++) {
      setUpload({ done: i, total: accepted.length, percent: 0 });
      try {
        const url = await uploadArticleImage(accepted[i], (percent) =>
          setUpload({ done: i, total: accepted.length, percent })
        );
        setPhotos((prev) => [...prev, withKey({ url, caption: "" })]);
        setError(null);
      } catch (err) {
        errors.push(`${accepted[i].name}: ${err instanceof Error ? err.message : "upload failed"}`);
      }
    }
    setUpload(null);
    setUploadErrors(errors);
    if (fileRef.current) fileRef.current.value = "";
  };

  const addLink = () => {
    const url = linkUrl.trim();
    if (!isSafeImageUrl(url)) {
      setUploadErrors(["Paste a full image link starting with https://"]);
      return;
    }
    if (room <= 0) return;
    setPhotos((prev) => [...prev, withKey({ url, caption: "" })]);
    setError(null);
    setLinkUrl("");
    setUploadErrors([]);
  };

  const update = (key: string, patch: Partial<GalleryPhoto>) =>
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const move = (index: number, to: number) =>
    setPhotos((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
  const remove = (key: string) => setPhotos((prev) => prev.filter((p) => p.key !== key));

  const save = async (status: ArticleStatus) => {
    setError(null);
    const input: GalleryInput = {
      slug,
      title,
      description,
      category: category as GalleryInput["category"],
      photos: photos.map(({ url, caption, credit }) => ({ url, caption, ...(credit ? { credit } : {}) })),
      status,
    };
    const problem = galleryInputError(input);
    if (problem) return setError(problem);
    setSaving(status);
    try {
      await saveCmsGallery(input, existing?.id);
      if (!existing) {
        // Next.js keeps this page alive: start empty the next time "New gallery" opens.
        setTitle("");
        setSlug("");
        setSlugEdited(false);
        setDescription("");
        setCategory("");
        setPhotos([]);
        setUploadErrors([]);
      }
      setSaving(null);
      router.push(`/admin/galleries?saved=${status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the gallery.");
      setSaving(null);
    }
  };

  const isLive = existing?.status === "published";
  const busy = Boolean(saving || upload);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/galleries" className="text-sm font-medium text-stone-500 hover:text-stone-900">
            ← Galleries
          </Link>
          <h1 className="font-editorial text-2xl font-bold text-ink-900">
            {existing ? "Edit gallery" : "New gallery"}
          </h1>
        </div>
        {!readOnly && (
          <div className="flex flex-wrap gap-2">
            {isLive && existing && (
              <Link href={galleryPath(existing)} target="_blank" className={btnSecondary}>
                View on site
              </Link>
            )}
            {(!isLive || mayPublish) && (
              <button type="button" onClick={() => save("draft")} disabled={busy} className={mayPublish ? btnSecondary : btnPrimary}>
                {saving === "draft" ? "Saving…" : isLive ? "Unpublish (save as draft)" : "Save draft"}
              </button>
            )}
            {mayPublish && (
              <button type="button" onClick={() => save("published")} disabled={busy} className={btnPrimary}>
                {saving === "published" ? "Publishing…" : isLive ? "Update gallery" : "Publish"}
              </button>
            )}
          </div>
        )}
      </div>

      {readOnly && (
        <Notice tone="info">This gallery is live. Only an editor or owner can change it.</Notice>
      )}
      {!mayPublish && !readOnly && (
        <Notice tone="info">As a writer you save drafts. An editor or owner reviews and publishes them.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}

      <fieldset disabled={readOnly} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={`${card} space-y-4 p-5 lg:col-span-2`}>
          <div>
            <label htmlFor="gallery-title" className={label}>Title</label>
            <input
              id="gallery-title"
              value={title}
              maxLength={GALLERY_LIMITS.title}
              onChange={(e) => onTitle(e.target.value)}
              className={`${inputBase} mt-1`}
              placeholder="e.g. Diwali 2026: lights across India / दिवाली की रौनक"
            />
          </div>
          <div>
            <label htmlFor="gallery-slug" className={label}>Web address</label>
            <div className="mt-1 flex items-center rounded-md border border-stone-300 bg-stone-50 pl-3 text-sm">
              <span className="text-stone-500">/gallery/</span>
              <input
                id="gallery-slug"
                value={slug}
                maxLength={GALLERY_LIMITS.slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                aria-invalid={Boolean(slug) && !GALLERY_SLUG_PATTERN.test(slug)}
                className="w-full bg-transparent px-1 py-2 font-mono text-stone-900 focus:outline-none"
                placeholder="diwali-2026-photos"
              />
            </div>
            <p className="mt-1 text-xs text-stone-500">
              English letters, numbers and hyphens.{isLive ? " Changing it breaks links already shared." : ""}
            </p>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="gallery-description" className={label}>Description</label>
              <span className="font-mono text-xs text-stone-400">{description.length}/{GALLERY_LIMITS.description}</span>
            </div>
            <textarea
              id="gallery-description"
              rows={4}
              value={description}
              maxLength={GALLERY_LIMITS.description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputBase} mt-1`}
              placeholder="A short introduction shown above the photos and in search results."
            />
          </div>
        </div>

        <div className={`${card} space-y-4 p-5`}>
          <div>
            <label htmlFor="gallery-category" className={label}>Section (optional)</label>
            <select
              id="gallery-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${inputBase} mt-1`}
            >
              <option value="">No section</option>
              {sections.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="rounded-md bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
            <p className="font-semibold text-stone-800">{photos.length} of {GALLERY_LIMITS.photos} photos</p>
            <p className="mt-1">The first photo is the cover. Use the arrows or ★ to change the order.</p>
            {existing && (
              <p className="mt-1">
                Status: <span className="font-semibold">{isLive ? "Live" : "Draft"}</span>
              </p>
            )}
          </div>
        </div>

        <section className={`${card} space-y-4 p-5 lg:col-span-3`} aria-labelledby="photos-heading">
          <h2 id="photos-heading" className="text-base font-semibold text-ink-900">Photos</h2>

          {isImageUploadAvailable ? (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPT_ATTR}
                multiple
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => addFiles(e.target.files)}
              />
              <button
                type="button"
                disabled={busy || room <= 0}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  addFiles(e.dataTransfer.files);
                }}
                className={`flex w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed px-3 py-6 text-center transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-70 ${
                  dragging ? "border-brand-500 bg-brand-50" : "border-stone-300 bg-stone-50 hover:border-stone-500"
                }`}
              >
                <span className="text-sm font-semibold text-stone-800">
                  {upload
                    ? `Uploading ${upload.done + 1} of ${upload.total}… ${upload.percent}%`
                    : "Add photos: click to choose several, or drop them here"}
                </span>
                <span className="text-xs text-stone-500">
                  JPG, PNG, WebP, GIF or AVIF · resized automatically · max 5 MB each after compression
                </span>
                {upload && (
                  <span className="mt-2 h-1 w-full max-w-sm overflow-hidden rounded-full bg-stone-200">
                    <span
                      className="block h-full bg-brand-600 transition-all"
                      style={{ width: `${((upload.done + upload.percent / 100) / upload.total) * 100}%` }}
                    />
                  </span>
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-stone-500">
              Photo upload works on the staging and live sites. In local preview, add photos by link below.
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="gallery-link" className="sr-only">Image link</label>
            <input
              id="gallery-link"
              type="url"
              inputMode="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
              placeholder="…or paste an image link (https://…)"
              className={inputBase}
            />
            <button type="button" onClick={addLink} disabled={!linkUrl.trim() || room <= 0} className={btnSecondary}>
              Add by link
            </button>
          </div>

          {uploadErrors.length > 0 && (
            <Notice tone="error">
              {uploadErrors.map((m) => (
                <span key={m} className="block">{m}</span>
              ))}
            </Notice>
          )}

          {photos.length === 0 ? (
            <p className="rounded-md border border-stone-200 px-4 py-8 text-center text-sm text-stone-500">
              No photos yet.
            </p>
          ) : (
            <ol className="space-y-3">
              {photos.map((photo, index) => (
                <li key={photo.key} className="flex flex-col gap-3 rounded-md border border-stone-200 p-3 sm:flex-row">
                  <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-sm bg-stone-100 sm:h-28 sm:w-40">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any uploaded/linked image */}
                    <img src={photo.url} alt="" className="h-full w-full object-cover" />
                    <span className="absolute left-1.5 top-1.5 rounded-sm bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {index === 0 ? "Cover" : `#${index + 1}`}
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <label htmlFor={`cap-${photo.key}`} className="sr-only">Caption for photo {index + 1}</label>
                      <textarea
                        id={`cap-${photo.key}`}
                        rows={2}
                        value={photo.caption}
                        maxLength={GALLERY_LIMITS.caption}
                        onChange={(e) => update(photo.key, { caption: e.target.value })}
                        placeholder="Caption: what is in this photo?"
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label htmlFor={`credit-${photo.key}`} className="sr-only">Credit for photo {index + 1}</label>
                      <input
                        id={`credit-${photo.key}`}
                        value={photo.credit ?? ""}
                        maxLength={GALLERY_LIMITS.credit}
                        onChange={(e) => update(photo.key, { credit: e.target.value })}
                        placeholder="Credit (e.g. Photo: PTI)"
                        className={inputBase}
                      />
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1 sm:flex-col">
                    <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move photo ${index + 1} up`} title="Move up" className="rounded-md p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer">
                      <ArrowUpIcon />
                    </button>
                    <button type="button" onClick={() => move(index, index + 1)} disabled={index === photos.length - 1} aria-label={`Move photo ${index + 1} down`} title="Move down" className="rounded-md p-2 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer">
                      <ArrowDownIcon />
                    </button>
                    <button type="button" onClick={() => move(index, 0)} disabled={index === 0} aria-label={`Make photo ${index + 1} the cover`} title="Make cover" className="rounded-md p-2 text-amber-600 hover:bg-amber-50 disabled:opacity-30 cursor-pointer">
                      <StarIcon />
                    </button>
                    <button type="button" onClick={() => remove(photo.key)} aria-label={`Remove photo ${index + 1}`} title="Remove" className="rounded-md p-2 text-red-600 hover:bg-red-50 cursor-pointer">
                      <TrashIcon />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </fieldset>
    </div>
  );
}
