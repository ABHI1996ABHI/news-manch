"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fetchAllCmsArticles } from "@/lib/firestore-cms";
import { bylineToProfile } from "@/lib/authors";
import { AuthorProfile } from "@/types/news";
import { AuthorForm } from "@/components/admin/AuthorForm";
import { LogoLoader } from "@/components/LogoLoader";

/** ?from=<byline id> pre-fills from an existing article byline. */
function NewAuthor() {
  const from = useSearchParams().get("from");
  const [initial, setInitial] = useState<Partial<AuthorProfile> | null>(from ? null : {});

  useEffect(() => {
    if (!from) return;
    let cancelled = false;
    fetchAllCmsArticles()
      .then((articles) => {
        if (cancelled) return;
        const byline = articles.find((a) => a.author.id === from)?.author;
        // Keep legacy ids like "author-ravi-sharma" so existing links match.
        setInitial(byline ? bylineToProfile(byline) : {});
      })
      .catch(() => !cancelled && setInitial({}));
    return () => {
      cancelled = true;
    };
  }, [from]);

  if (!initial) return <LogoLoader className="py-10" size="sm" />;
  return <AuthorForm mode="create" initial={initial} />;
}

export default function NewAuthorPage() {
  return (
    <Suspense fallback={<LogoLoader className="py-10" size="sm" />}>
      <NewAuthor />
    </Suspense>
  );
}
