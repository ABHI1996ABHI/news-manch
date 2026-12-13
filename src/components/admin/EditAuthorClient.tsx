"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCmsAuthor } from "@/lib/firestore-cms";
import { AuthorProfile } from "@/types/news";
import { AuthorForm } from "@/components/admin/AuthorForm";

export function EditAuthorClient({ slug }: { slug: string }) {
  const [author, setAuthor] = useState<AuthorProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCmsAuthor(slug)
      .then((a) => {
        if (cancelled) return;
        if (a) setAuthor(a);
        else setError("Author not found.");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Failed to load author."));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error) {
    return (
      <div className="space-y-3 py-10 text-center text-sm text-stone-600">
        <p>{error}</p>
        <Link href="/admin/authors" className="font-semibold text-brand-700 hover:underline">
          Back to authors
        </Link>
      </div>
    );
  }
  if (!author) return <p className="py-10 text-center text-sm text-stone-500">Loading author…</p>;
  return <AuthorForm mode="edit" initial={author} />;
}
