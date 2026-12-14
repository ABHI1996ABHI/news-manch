import Link from "next/link";

interface SectionHeadingProps {
  id: string;
  title: string;
  /** Small text or link on the right. */
  aside?: React.ReactNode;
  href?: string;
  linkLabel?: string;
  size?: "md" | "lg";
}

export function SectionHeading({ id, title, aside, href, linkLabel, size = "md" }: SectionHeadingProps) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-ink-900 pb-3">
      <h2
        id={id}
        className={`font-display font-bold tracking-tight text-ink-950 ${
          size === "lg" ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
        }`}
      >
        {title}
      </h2>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
        >
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      ) : (
        aside && <span className="shrink-0 font-mono text-xs text-stone-500">{aside}</span>
      )}
    </div>
  );
}
