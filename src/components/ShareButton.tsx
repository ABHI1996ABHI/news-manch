"use client";

import { useState } from "react";

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyLink}
      className="inline-flex items-center gap-1.5 rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:border-stone-900 hover:text-stone-950 transition-colors"
    >
      {copied ? "✓ Link Copied" : "Share Story"}
    </button>
  );
}
