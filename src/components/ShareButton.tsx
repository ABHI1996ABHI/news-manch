"use client";

import { useState } from "react";

interface ShareButtonProps {
  /** Canonical story URL. */
  url: string;
  title: string;
  /** Without "#"; added to the X post. */
  hashtags?: string[];
}

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:border-stone-900 hover:text-stone-950 transition-colors";

export function ShareButton({ url, title, hashtags = [] }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const xShare = new URL("https://x.com/intent/post");
  xShare.searchParams.set("url", url);
  xShare.searchParams.set("text", title);
  if (hashtags.length) xShare.searchParams.set("hashtags", hashtags.join(","));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={xShare.toString()}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
      >
        Share on X
      </a>
      <button type="button" onClick={handleCopyLink} className={`${buttonClass} cursor-pointer`}>
        {copied ? "✓ Link Copied" : "Copy Link"}
      </button>
    </div>
  );
}
