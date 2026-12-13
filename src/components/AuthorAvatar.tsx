import Image from "next/image";
import { authorInitials } from "@/lib/authors";

const SIZES = {
  sm: "h-10 w-10 text-xs",
  md: "h-14 w-14 text-sm",
  lg: "h-28 w-28 text-3xl sm:h-32 sm:w-32",
} as const;

/** Author photo, or initials on charcoal when there's no photo. */
export function AuthorAvatar({
  name,
  photoUrl,
  size = "sm",
}: {
  name: string;
  photoUrl?: string;
  size?: keyof typeof SIZES;
}) {
  const cls = `${SIZES[size]} shrink-0 overflow-hidden rounded-full`;
  if (photoUrl) {
    const px = size === "lg" ? 256 : size === "md" ? 112 : 80;
    return (
      <span className={`${cls} relative block bg-stone-200`}>
        <Image src={photoUrl} alt={name} fill sizes={`${px / 2}px`} className="object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`${cls} flex items-center justify-center bg-ink-900 font-bold text-white`}
    >
      {authorInitials(name)}
    </span>
  );
}
