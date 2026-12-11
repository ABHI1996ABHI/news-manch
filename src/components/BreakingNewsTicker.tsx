"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BreakingNewsItem } from "@/types/news";
import { formatTimeUTC } from "@/lib/format";

interface BreakingNewsTickerProps {
  items: BreakingNewsItem[];
}

export function BreakingNewsTicker({ items }: BreakingNewsTickerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % items.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [items.length, isPaused]);

  if (items.length === 0) return null;

  const currentItem = items[activeIndex];

  const handlePrev = () => {
    setActiveIndex((current) => (current - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    setActiveIndex((current) => (current + 1) % items.length);
  };

  return (
    <div
      className="bg-stone-950 text-stone-100 border-b border-stone-800"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-2 text-xs sm:text-sm">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xs bg-red-700 px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              Breaking
            </span>

            <span className="hidden sm:inline-block shrink-0 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {currentItem.label}
            </span>

            <Link
              href={`/article/${currentItem.articleSlug}`}
              className="truncate font-medium text-stone-100 hover:text-amber-200 hover:underline underline-offset-4 transition-colors"
            >
              {currentItem.headline}
            </Link>

            <span className="hidden md:inline-block shrink-0 text-xs text-stone-400 font-mono">
              {formatTimeUTC(currentItem.publishedAt)}
            </span>
          </div>

          {items.length > 1 && (
            <div className="flex shrink-0 items-center gap-1">
              <span className="hidden sm:inline-block mr-1.5 font-mono text-[11px] text-stone-400">
                {activeIndex + 1}/{items.length}
              </span>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous breaking headline"
                className="rounded px-1.5 py-0.5 text-stone-400 hover:bg-stone-800 hover:text-white transition-colors"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((paused) => !paused)}
                aria-label={isPaused ? "Resume ticker" : "Pause ticker"}
                className="rounded px-1.5 py-0.5 text-[10px] font-mono text-stone-400 hover:bg-stone-800 hover:text-white transition-colors"
              >
                {isPaused ? "▶" : "❚❚"}
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next breaking headline"
                className="rounded px-1.5 py-0.5 text-stone-400 hover:bg-stone-800 hover:text-white transition-colors"
              >
                ›
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
