import { Gallery } from "@/types/news";
import { SectionHeading } from "@/components/home/SectionHeading";
import { GalleryCard } from "@/components/gallery/GalleryCard";

/** Homepage "Photo Galleries" row (hidden until a gallery is published). */
export function GalleryStrip({ galleries }: { galleries: Gallery[] }) {
  if (galleries.length === 0) return null;
  return (
    <section aria-labelledby="galleries-heading">
      <SectionHeading id="galleries-heading" title="Photo Galleries" size="lg" href="/gallery" linkLabel="All galleries" />
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {galleries.map((gallery) => (
          <GalleryCard key={gallery.id} gallery={gallery} />
        ))}
      </div>
    </section>
  );
}
