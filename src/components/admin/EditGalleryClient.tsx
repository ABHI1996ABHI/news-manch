"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCmsGallery } from "@/lib/firestore-cms";
import { Gallery } from "@/types/news";
import { GalleryForm } from "@/components/admin/GalleryForm";
import { LogoLoader } from "@/components/LogoLoader";

export function EditGalleryClient({ id }: { id: string }) {
  const [gallery, setGallery] = useState<Gallery | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCmsGallery(id)
      .then((g) => {
        if (cancelled) return;
        if (g) setGallery(g);
        else setError("Gallery not found.");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Failed to load the gallery."));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="space-y-3 py-10 text-center text-sm text-stone-600">
        <p>{error}</p>
        <Link href="/admin/galleries" className="font-semibold text-brand-700 hover:underline">
          Back to galleries
        </Link>
      </div>
    );
  }
  if (!gallery) return <LogoLoader className="py-10" size="sm" label="Loading gallery…" />;
  // Remount on fresh data (the page is kept alive between visits).
  return <GalleryForm key={gallery.updatedAt ?? gallery.id} existing={gallery} />;
}
