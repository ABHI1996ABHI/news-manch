"use client";

import dynamic from "next/dynamic";

/**
 * Browser-only, lazily loaded article editor. Tiptap calls Math.random()
 * and touches the DOM while rendering, which Next.js prerendering rejects,
 * and its bundle is large, so it is neither server-rendered nor shipped
 * to pages that don't edit articles.
 */
export const RichTextEditor = dynamic(
  () => import("./RichTextEditor").then((m) => m.RichTextEditor),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[32rem] rounded-xs border border-stone-300 bg-white p-6 text-sm text-stone-400">
        Loading editor…
      </div>
    ),
  }
);
