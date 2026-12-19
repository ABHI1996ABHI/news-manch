import Link from "next/link";
import { BreakingNewsItem } from "@/types/news";

interface BreakingNewsTickerProps {
  items: BreakingNewsItem[];
}

/**
 * Orange headline strip under the menu. Headlines scroll continuously left
 * to right (paused on hover or keyboard focus; static and swipeable for readers who
 * prefer reduced motion). The list is rendered twice for a seamless loop;
 * the copy is hidden from screen readers and the keyboard.
 */
export function BreakingNewsTicker({ items }: BreakingNewsTickerProps) {
  if (items.length === 0) return null;
  const breaking = items[0].breaking;
  // ~7s per headline keeps the reading speed steady whatever the count.
  const duration = `${Math.max(30, items.length * 7)}s`;

  const renderList = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((item) => (
        <li key={item.id} className="flex shrink-0 items-center gap-3">
          <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-white/70" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-100">
            {item.label}
          </span>
          <Link
            href={`/article/${item.articleSlug}`}
            tabIndex={copy ? -1 : undefined}
            className="whitespace-nowrap font-medium text-white underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {item.headline}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label={breaking ? "Breaking news" : "Latest headlines"}
      className="ticker bg-brand-600 text-white"
    >
      <div className="mx-auto flex max-w-7xl items-stretch px-4 sm:px-6 lg:px-8">
        <span className="relative z-10 flex shrink-0 items-center gap-2 bg-ink-900 px-3 py-2 text-[11px] font-bold uppercase tracking-wider sm:px-4">
          {breaking && (
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-400 motion-safe:animate-pulse" />
          )}
          {breaking ? "Breaking" : "Latest"}
        </span>
        <div className="no-scrollbar relative min-w-0 flex-1 overflow-x-auto py-2 text-sm motion-safe:overflow-hidden">
          <div
            className="ticker-track flex w-max pl-4"
            style={{ "--ticker-duration": duration } as React.CSSProperties}
          >
            {renderList(false)}
            {renderList(true)}
          </div>
        </div>
      </div>
    </section>
  );
}
