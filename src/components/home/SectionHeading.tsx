import Link from "next/link";

interface SectionHeadingProps {
  id: string;
  title: string;
  /** Small text or link on the right. */
  aside?: React.ReactNode;
  href?: string;
  linkLabel?: string;
  size?: "md" | "lg";
  /** Light text, for dark panels. */
  inverted?: boolean;
}

export function SectionHeading({
  id,
  title,
  aside,
  href,
  linkLabel,
  size = "md",
  inverted = false,
}: SectionHeadingProps) {
  return (
    <div
      className={`flex items-end justify-between gap-4 border-b-2 pb-2.5 ${
        inverted ? "border-white/20" : "border-ink-900"
      }`}
    >
      <h2
        id={id}
        className={`flex items-center gap-3 font-display font-bold tracking-tight ${
          inverted ? "text-white" : "text-ink-950"
        } ${size === "lg" ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}
      >
        <span aria-hidden="true" className="h-[0.9em] w-1.5 shrink-0 rounded-xs bg-brand-500" />
        {title}
      </h2>
      {href && linkLabel ? (
        <Link
          href={href}
          className={`inline-flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline ${
            inverted ? "text-brand-300" : "text-brand-700"
          }`}
        >
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      ) : (
        aside && (
          <span className={`shrink-0 text-xs font-medium ${inverted ? "text-stone-300" : "text-stone-500"}`}>
            {aside}
          </span>
        )
      )}
    </div>
  );
}
