import Link from "next/link";
import { categoryName } from "@/lib/categories";

/** Solid desk colours; all keep white text at 4.5:1 or better. */
const DESK_COLORS: Record<string, string> = {
  politics: "bg-red-700",
  entertainment: "bg-fuchsia-700",
  business: "bg-emerald-700",
  lifestyle: "bg-amber-700",
  fashion: "bg-pink-700",
  travel: "bg-teal-700",
  auto: "bg-slate-700",
  sports: "bg-blue-700",
  world: "bg-sky-800",
  technology: "bg-indigo-700",
  science: "bg-cyan-800",
  culture: "bg-violet-700",
  podcast: "bg-orange-700",
  opinion: "bg-brand-700",
};

export function deskColor(slug: string): string {
  return DESK_COLORS[slug] ?? "bg-ink-900";
}

interface CategoryBadgeProps {
  slug: string;
  /** Section name when known (custom sections); defaults to the built-in name. */
  name?: string;
  /** Plain label (e.g. on top of a linked image) instead of a link. */
  asLabel?: boolean;
  className?: string;
}

export function CategoryBadge({ slug, name, asLabel = false, className = "" }: CategoryBadgeProps) {
  const classes = `inline-block rounded-xs px-2 py-1 text-[11px] font-bold uppercase leading-none tracking-wider text-white ${deskColor(slug)} ${className}`;
  if (asLabel) return <span className={classes}>{categoryName(slug, name)}</span>;
  return (
    <Link href={`/category/${slug}`} className={`${classes} transition-opacity hover:opacity-90`}>
      {categoryName(slug, name)}
    </Link>
  );
}
