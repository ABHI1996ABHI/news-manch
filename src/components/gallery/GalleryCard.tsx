import Image from "next/image";
import Link from "next/link";
import { formatShortDate } from "@/lib/format";
import { galleryPath } from "@/lib/galleries";
import { Gallery } from "@/types/news";

/** Cover photo, photo count and title of a gallery. */
export function GalleryCard({ gallery, inverted = false, priority = false }: { gallery: Gallery; inverted?: boolean; priority?: boolean }) {
  const cover = gallery.photos[0];
  const count = gallery.photos.length;
  return (
    <article className="group relative">
      <div className={`relative aspect-4/3 overflow-hidden rounded-sm ${inverted ? "bg-ink-800" : "bg-stone-200"}`}>
        <Image
          src={cover.url}
          alt={cover.caption || gallery.title}
          fill
          priority={priority}
          unoptimized={cover.url.endsWith(".svg")}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-xs bg-black/75 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <rect x="3" y="5" width="18" height="15" rx="2" />
            <circle cx="12" cy="12.5" r="3.5" />
            <path d="M8 5l1.5-2h5L16 5" />
          </svg>
          {count} {count === 1 ? "photo" : "photos"}
        </span>
      </div>
      <h3
        className={`mt-3 line-clamp-3 font-display text-base font-semibold leading-snug ${
          inverted ? "text-white group-hover:text-brand-200" : "text-ink-950 group-hover:text-brand-700"
        }`}
      >
        <Link
          href={galleryPath(gallery)}
          className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand-400"
        >
          <span className="sr-only">Photo gallery: </span>
          {gallery.title}
        </Link>
      </h3>
      <p className={`mt-1 text-xs ${inverted ? "text-stone-400" : "text-stone-500"}`}>
        <time dateTime={gallery.publishedAt}>{formatShortDate(gallery.publishedAt)}</time>
      </p>
    </article>
  );
}
