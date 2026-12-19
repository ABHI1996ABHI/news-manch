"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchCmsArticleById } from "@/lib/firestore-cms";
import { Article } from "@/types/news";
import { ArticleEditorForm } from "@/components/admin/ArticleEditorForm";
import { LogoLoader } from "@/components/LogoLoader";

export function EditArticleClient({ articleId }: { articleId: string }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCmsArticleById(articleId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setError("Article not found.");
        } else {
          setArticle(found);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load article."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [articleId]);

  if (loading) {
    return (
      <LogoLoader className="py-16" label="Loading the story…" />
    );
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-4">
        <p className="text-sm font-semibold text-red-700">
          {error ?? "Article not found."}
        </p>
        <Link
          href="/admin/articles"
          className="inline-block rounded-xs bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
        >
          Back to Articles Manager
        </Link>
      </div>
    );
  }

  return <ArticleEditorForm mode="edit" existingArticle={article} />;
}
