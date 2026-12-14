"use client";

import { useEffect, useState } from "react";
import { formatShortDate, formatTimeAgo } from "@/lib/format";

/**
 * Shows "4m ago" for recent stories. The server (and cached pages) render
 * the plain date; the relative time is filled in on the reader's device so
 * it never goes stale in the cache.
 */
export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const [label, setLabel] = useState(() => formatShortDate(iso));

  useEffect(() => {
    const update = () => setLabel(formatTimeAgo(iso, Date.now()) ?? formatShortDate(iso));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [iso]);

  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {label}
    </time>
  );
}
