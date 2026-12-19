"use client";

import { useCallback, useEffect, useState } from "react";
import { Article } from "@/types/news";
import { TopCard } from "@/components/home/TopCard";

/** Time each featured story stays on screen. */
const SLIDE_MS = 5000;

/**
 * The home page's top slot: two Featured stories side by side, rotating by
 * itself to the next two (four Featured stories = two pages). It stops only for the pause button, keyboard focus inside it, or
 * a hidden tab. With "reduce motion" on, slides still advance but switch
 * instantly instead of fading. Every slide stays in the HTML for search.
 */
export function FeaturedCarousel({ articles }: { articles: Article[] }) {
  // Pages of two stories each.
  const pages: Article[][] = [];
  for (let i = 0; i < articles.length; i += 2) pages.push(articles.slice(i, i + 2));
  const count = pages.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false); // pause button
  const [held, setHeld] = useState(false); // keyboard focus inside
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const playing = count > 1 && !paused && !held && !hidden;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, active, count]);

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  const renderPage = (page: Article[], first: boolean) => (
    <div className="grid h-full grid-cols-1 gap-6 sm:grid-cols-2">
      {page.map((article) => (
        <TopCard key={article.id} article={article} size="lead" priority={first} />
      ))}
    </div>
  );

  if (count === 0) return null;
  if (count === 1) return renderPage(pages[0], true);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured stories"
      className="relative"
      // Keyboard focus pauses (WCAG 2.2.2); mouse clicks on the dots don't.
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) setHeld(true);
      }}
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
        {pages.map((page, i) => (
          <div
            key={page[0].id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            inert={i !== active}
            className={`col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${
              i === active ? "z-[1] opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {renderPage(page, i === 0)}
          </div>
        ))}
      </div>

      {/* Controls: top-right, clear of the headline. */}
      <div className="absolute right-3 top-3 z-[2] flex items-center gap-1.5 rounded-full bg-ink-950/60 px-2 py-1.5 backdrop-blur-sm sm:right-4 sm:top-4">
        <button
          type="button"
          onClick={() => go(active - 1)}
          aria-label="Previous stories"
          className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-brand-400 cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        {pages.map((page, i) => (
          <button
            key={page[0].id}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show stories ${i + 1} of ${count}: ${page.map((a) => a.title).join(" / ")}`}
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
          aria-label="Next stories"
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
