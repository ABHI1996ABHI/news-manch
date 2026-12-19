"use client";

import { useCallback, useEffect, useState } from "react";
import { Article } from "@/types/news";
import { LeadStory } from "@/components/home/LeadStory";

/** Time each featured story stays on screen. */
const SLIDE_MS = 2000;

/**
 * The home page's top slot: rotates through up to four Featured stories.
 * Pauses while the reader hovers or focuses it, when the tab is hidden, or
 * with the pause button; never auto-rotates for people who ask for reduced
 * motion. Every slide stays in the HTML so search engines see all of them.
 */
export function FeaturedCarousel({ articles }: { articles: Article[] }) {
  const count = articles.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false); // pause button
  const [held, setHeld] = useState(false); // hover / keyboard focus
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const playing = count > 1 && !paused && !held && !reducedMotion && !hidden;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, active, count]);

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  if (count === 0) return null;
  if (count === 1) return <LeadStory article={articles[0]} />;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured stories"
      className="relative"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
    >
      {/* All slides share one grid cell, so the box keeps the slide height. */}
      <div className="grid" aria-live={playing ? "off" : "polite"}>
        {articles.map((article, i) => (
          <div
            key={article.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            inert={i !== active}
            className={`col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${
              i === active ? "z-[1] opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <LeadStory article={article} priority={i === 0} />
          </div>
        ))}
      </div>

      {/* Controls: top-right, clear of the headline. */}
      <div className="absolute right-3 top-3 z-[2] flex items-center gap-1.5 rounded-full bg-ink-950/60 px-2 py-1.5 backdrop-blur-sm sm:right-4 sm:top-4">
        <button
          type="button"
          onClick={() => go(active - 1)}
          aria-label="Previous story"
          className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-brand-400 cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        {articles.map((article, i) => (
          <button
            key={article.id}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show story ${i + 1}: ${article.title}`}
            aria-current={i === active ? "true" : undefined}
            className="grid h-8 w-6 place-items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-400 rounded-full"
          >
            <span
              className={`block h-2 rounded-full transition-all motion-reduce:transition-none ${
                i === active ? "w-5 bg-brand-500" : "w-2 bg-white/60 hover:bg-white"
              }`}
            />
          </button>
        ))}
        <button
          type="button"
          onClick={() => go(active + 1)}
          aria-label="Next story"
          className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-brand-400 cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play carousel" : "Pause carousel"}
          className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-brand-400 cursor-pointer"
        >
          {paused ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          )}
        </button>
      </div>
    </section>
  );
}
