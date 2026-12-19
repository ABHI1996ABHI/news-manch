"use client";

import dynamic from "next/dynamic";
import { LogoLoader } from "@/components/LogoLoader";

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
      <div className="flex min-h-[32rem] items-center justify-center rounded-xs border border-stone-300 bg-white p-6">
        <LogoLoader size="sm" label="Loading the editor…" />
      </div>
    ),
  }
);
