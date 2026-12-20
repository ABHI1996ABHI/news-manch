import { NextResponse, type NextRequest } from "next/server";
import legacy from "@/data/wp-redirects.json";

/**
 * Runs before rendering, so crawlers get real status codes:
 *
 * 1. Old WordPress story addresses (theunfilteredmanch.com/<post-slug>/) move
 *    permanently (308) to /article/<slug>, so search rankings and links
 *    already shared on social media carry over to the new site.
 * 2. Unknown /article/, /author/ and /category/ addresses get a real 404.
 *    (With Cache Components the page shell is sent before the page can call
 *    notFound(), which would leave a 200 status.)
 */
const REDIRECTS: Record<string, string> = legacy;

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const norm = (value: string) => decode(value).normalize("NFC");

type Kind = "articles" | "authors" | "categories";
const KINDS: Record<string, Kind> = { article: "articles", author: "authors", category: "categories" };

/** Reuse the list for a while; re-check before calling anything missing. */
const LIST_TTL_MS = 5 * 60_000;
const RECHECK_AFTER_MS = 5_000;

let known: { sets: Record<Kind, Set<string>>; at: number } | null = null;
let inflight: Promise<boolean> | null = null;

function refresh(origin: string): Promise<boolean> {
  inflight ??= (async () => {
    try {
      const res = await fetch(new URL("/api/known-pages", origin), {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as Partial<Record<Kind, unknown>>;
      const sets = {} as Record<Kind, Set<string>>;
      for (const kind of ["articles", "authors", "categories"] as const) {
        const list = data[kind];
        if (!Array.isArray(list)) return false;
        sets[kind] = new Set(list.filter((x): x is string => typeof x === "string").map(norm));
      }
      // An empty story list means something is off (e.g. the database is
      // unreachable): don't judge pages by it.
      if (sets.articles.size === 0 || sets.categories.size === 0) return false;
      known = { sets, at: Date.now() };
      return true;
    } catch {
      return false;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** False only when we're sure the page doesn't exist; any doubt → true. */
async function pageExists(kind: Kind, slug: string, origin: string): Promise<boolean> {
  if (!known || Date.now() - known.at > LIST_TTL_MS) await refresh(origin);
  if (!known) return true;
  if (known.sets[kind].has(slug)) return true;
  // Maybe just published: look again with a fresh list before saying 404.
  if (Date.now() - known.at > RECHECK_AFTER_MS) {
    if (!(await refresh(origin))) return true;
    if (known.sets[kind].has(slug)) return true;
  }
  return false;
}

/**
 * Rewrite to an address that has no page: Next.js then serves app/not-found
 * with a real 404 status. (A rewrite to a real page would keep a 200.)
 */
function notFound(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/__page-not-found";
  url.search = "";
  return NextResponse.rewrite(url);
}

export async function proxy(request: NextRequest) {
  const parts = request.nextUrl.pathname.split("/").filter(Boolean);

  if (parts.length === 2 && KINDS[parts[0]]) {
    const exists = await pageExists(KINDS[parts[0]], norm(parts[1]), request.nextUrl.origin);
    return exists ? NextResponse.next() : notFound(request);
  }

  if (parts.length !== 1) return NextResponse.next();
  const target = REDIRECTS[norm(parts[0])];
  if (!target) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/article/${target}`;
  url.search = "";
  return NextResponse.redirect(url, 308);
}

// WordPress post URLs (one segment) and story/author/section pages.
export const config = {
  matcher: [
    "/:slug",
    "/:slug/",
    "/article/:slug",
    "/article/:slug/",
    "/author/:slug",
    "/author/:slug/",
    "/category/:slug",
    "/category/:slug/",
  ],
};
