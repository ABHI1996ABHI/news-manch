"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { GalleryPhoto } from "@/types/news";

/**
 * Gallery photos one after another with their captions (readable and
 * indexable without JavaScript), plus a full-screen viewer: tap a photo,
 * then use the arrows, arrow keys or a swipe; Esc closes.
 */
export function GalleryViewer({ photos, title }: { photos: GalleryPhoto[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const total = photos.length;

  return (
    <>
      <ol className="space-y-10">
        {photos.map((photo, index) => (
          <li key={`${photo.url}-${index}`}>
            <figure>
              <button
                type="button"
                onClick={() => setOpen(index)}
                className="group relative block aspect-3/2 w-full cursor-zoom-in overflow-hidden rounded-sm bg-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                aria-label={`Open photo ${index + 1} of ${total} in full screen`}
              >
                <Image
                  src={photo.url}
                  alt={photo.caption || `${title}, photo ${index + 1}`}
                  fill
                  priority={index === 0}
                  unoptimized={photo.url.endsWith(".svg")}
                  sizes="(max-width: 1024px) 100vw, 900px"
                  className="object-contain"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 rounded-xs bg-black/70 p-1.5 text-white opacity-80 transition-opacity group-hover:opacity-100"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                  </svg>
                </span>
              </button>
              <figcaption className="mt-3 flex gap-3 text-sm leading-relaxed text-stone-700">
                <span className="shrink-0 font-mono text-xs font-semibold leading-6 text-brand-700">
                  {index + 1}/{total}
                </span>
                <span>
                  {photo.caption}
                  {photo.credit && (
                    <span className="mt-0.5 block text-xs uppercase tracking-wider text-stone-500">{photo.credit}</span>
                  )}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ol>
      {open !== null && (
        <Lightbox photos={photos} title={title} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function Lightbox({
  photos,
  title,
  index,
  onIndex,
  onClose,
}: {
  photos: GalleryPhoto[];
  title: string;
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const total = photos.length;
  const photo = photos[index];
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback((step: number) => onIndex((index + step + total) % total), [index, total, onIndex]);

  // Focus the close button, lock page scroll, and give focus back on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab") {
        // Keep keyboard focus inside the viewer.
        const items = dialogRef.current?.querySelectorAll<HTMLElement>("button");
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  // Load the neighbours early so next/previous feel instant.
  const neighbours = total > 1 ? [photos[(index + 1) % total], photos[(index - 1 + total) % total]] : [];

  const navButton =
    "absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white cursor-pointer";

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: photo ${index + 1} of ${total}`}
      className="fixed inset-0 z-100 flex flex-col bg-black text-white"
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p className="font-mono text-sm font-semibold" aria-live="polite">
          {index + 1} / {total}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close full-screen view"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <Image
          key={photo.url}
          src={photo.url}
          alt={photo.caption || `${title}, photo ${index + 1}`}
          fill
          unoptimized={photo.url.endsWith(".svg")}
          sizes="100vw"
          className="object-contain"
        />
        {total > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${navButton} left-3`}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${navButton} right-3`}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </div>

      {(photo.caption || photo.credit) && (
        <div className="max-h-[30vh] overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
          <p className="mx-auto max-w-3xl text-sm leading-relaxed text-stone-100">{photo.caption}</p>
          {photo.credit && <p className="mt-1 text-xs uppercase tracking-wider text-stone-400">{photo.credit}</p>}
        </div>
      )}

      <div className="hidden" aria-hidden="true">
        {neighbours.map((p, i) => (
          <Image key={`${p.url}-${i}`} src={p.url} alt="" fill loading="eager" unoptimized={p.url.endsWith(".svg")} sizes="100vw" />
        ))}
      </div>
    </div>
  );
}
