import Image from "next/image";
import Link from "next/link";
import { Article } from "@/types/news";

/** Small square photo for headline lists (decorative: the headline is the link). */
export function StoryThumb({ article, size = "md" }: { article: Article; size?: "sm" | "md" }) {
  return (
    <Link
      href={`/article/${article.slug}`}
      tabIndex={-1}
      aria-hidden="true"
      className={`relative shrink-0 overflow-hidden rounded-sm bg-stone-200 ${
        size === "sm" ? "h-16 w-16" : "h-20 w-28 sm:h-24 sm:w-36"
      }`}
    >
      <Image
        src={article.imageUrl}
        alt=""
        fill
        unoptimized={article.imageUrl.endsWith(".svg")}
        sizes={size === "sm" ? "64px" : "144px"}
        className="object-cover"
      />
    </Link>
  );
}
