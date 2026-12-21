import { NextResponse, type NextRequest } from "next/server";
import legacy from "@/data/wp-redirects.json";
import wpUploads from "@/data/wp-uploads.json";

/**
 * Runs before rendering, so crawlers get real status codes:
 *
 * 1. Old WordPress story addresses (theunfilteredmanch.com/<post-slug>/) move
 *    permanently (308) to /article/<slug>, so search rankings and links
 *    already shared on social media carry over to the new site.
 * 2. Unknown /article/, /author/, /category/ and /gallery/ addresses get a real 404.
 *    (With Cache Components the page shell is sent before the page can call
 *    notFound(), which would leave a 200 status.)
 * 3. Old uploaded files (/wp-content/uploads/YYYY/MM/name) move to the same
 *    file in Firebase Storage (copied there by the WordPress import).
 * 4. Other host names (App Hosting address, www) move to the public site
 *    address, once SITE_HOST_ALIASES is set at go-live.
 * Other old WordPress addresses are in src/config/legacy-redirects.ts.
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

type Kind = "articles" | "authors" | "categories" | "galleries";
const KINDS: Record<string, Kind> = { article: "articles", author: "authors", category: "categories", gallery: "galleries" };

/** Reuse the list for a while; re-check before calling anything missing. */
const LIST_TTL_MS = 5 * 60_000;
const RECHECK_AFTER_MS = 5_000;

let known: { sets: Record<Kind, Set<string>>; at: number } | null = null;
let inflight: Promise<boolean> | null = null;

/**
 * Where to read the list: the app itself inside its container first (the
 * public address may not be reachable from the server), then the request's
 * own origin (local `next dev` / `next start`).
 */
function listUrls(origin: string): string[] {
  const urls = [];
  if (process.env.PORT) urls.push(`http://127.0.0.1:${process.env.PORT}/api/known-pages`);
  urls.push(new URL("/api/known-pages", origin).toString());
  return urls;
}

let lastWarnAt = 0;
function warnOnce(message: string) {
  if (Date.now() - lastWarnAt < 60_000) return;
  lastWarnAt = Date.now();
  console.warn(`[proxy] page list: ${message}`);
}

async function fetchList(origin: string): Promise<Response | null> {
  const errors: string[] = [];
  for (const url of listUrls(origin)) {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (res.ok) return res;
      errors.push(`${new URL(url).host} ${res.status}`);
    } catch (error) {
      errors.push(`${new URL(url).host} ${(error as Error).message}`);
    }
  }
  warnOnce(`couldn't load (${errors.join("; ")}); letting pages decide`);
  return null;
}

function refresh(origin: string): Promise<boolean> {
  inflight ??= (async () => {
    try {
      const res = await fetchList(origin);
      if (!res) return false;
      const data = (await res.json()) as Partial<Record<Kind, unknown>>;
      const sets = {} as Record<Kind, Set<string>>;
      for (const kind of ["articles", "authors", "categories", "galleries"] as const) {
        const list = data[kind];
        if (!Array.isArray(list)) return false;
        sets[kind] = new Set(list.filter((x): x is string => typeof x === "string").map(norm));
      }
      // An empty story list means something is off (e.g. the database is
      // unreachable): don't judge pages by it.
      if (sets.articles.size === 0 || sets.categories.size === 0) {
        warnOnce("empty list; letting pages decide");
        return false;
      }
      known = { sets, at: Date.now() };
      return true;
    } catch (error) {
      warnOnce(`bad response (${(error as Error).message}); letting pages decide`);
      return false;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

type Check = "found" | "missing" | "unchecked";

/** "missing" only when we're sure the page doesn't exist; any doubt → "unchecked". */
async function checkPage(kind: Kind, slug: string, origin: string): Promise<Check> {
  if (!known || Date.now() - known.at > LIST_TTL_MS) await refresh(origin);
  if (!known) return "unchecked";
  if (known.sets[kind].has(slug)) return "found";
  // Maybe just published: look again with a fresh list before saying 404.
  if (Date.now() - known.at > RECHECK_AFTER_MS) {
    if (!(await refresh(origin))) return "unchecked";
    if (known.sets[kind].has(slug)) return "found";
  }
  return "missing";
}

/**
 * Rewrite to an address that has no page: Next.js then serves app/not-found
 * with a real 404 status. (A rewrite to a real page would keep a 200.)
 */
function notFound(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/__page-not-found";
  url.search = "";
  return withCheck(NextResponse.rewrite(url), "missing");
}

/** What the check decided, for debugging with curl -I. */
function withCheck(res: NextResponse, check: Check) {
  res.headers.set("x-page-check", check);
  return res;
}

/** Lower-case host names that should move to NEXT_PUBLIC_SITE_URL. */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";
const HOST_ALIASES = new Set(
  (process.env.SITE_HOST_ALIASES ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
);

/** The host the reader typed (App Hosting forwards it). */
function requestHost(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return (forwarded || request.headers.get("host") || "").toLowerCase().replace(/:\d+$/, "");
}

const UPLOADS = new Set<string>(wpUploads);
const STORAGE_BUCKET = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "";

/** /wp-content/uploads/2025/02/a-300x200.jpg → the imported file's public URL. */
function uploadUrl(parts: string[]): string | null {
  if (parts.length !== 5 || !STORAGE_BUCKET) return null;
  const [, , year, month, file] = parts;
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month)) return null;
  // Same naming as the import: YYYY-MM-<file, unsafe characters → "-">.
  const safe = (name: string) => `${year}-${month}-${name.replace(/[^A-Za-z0-9._-]/g, "-").slice(-100)}`;
  const name = decode(file);
  // WordPress also served resized copies (name-300x200.jpg) and "-scaled" originals.
  const candidates = [name, name.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, "$1"), name.replace(/-scaled(\.[a-z0-9]+)$/i, "$1")];
  for (const candidate of candidates) {
    const object = safe(candidate);
    if (UPLOADS.has(object)) {
      const path = encodeURIComponent(`article-images/wp-import/${object}`);
      return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${path}?alt=media`;
    }
  }
  return null;
}

export async function proxy(request: NextRequest) {
  if (HOST_ALIASES.size > 0 && SITE_URL && HOST_ALIASES.has(requestHost(request))) {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, SITE_URL);
    return NextResponse.redirect(target, 308);
  }

  const parts = request.nextUrl.pathname.split("/").filter(Boolean);

  if (parts[0] === "wp-content" && parts[1] === "uploads") {
    const target = uploadUrl(parts);
    return target ? NextResponse.redirect(target, 301) : NextResponse.next();
  }

  if (parts.length === 2 && KINDS[parts[0]]) {
    const check = await checkPage(KINDS[parts[0]], norm(parts[1]), request.nextUrl.origin);
    return check === "missing" ? notFound(request) : withCheck(NextResponse.next(), check);
  }

  if (parts.length !== 1) return NextResponse.next();
  const target = REDIRECTS[norm(parts[0])];
  if (!target) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/article/${target}`;
  url.search = "";
  return NextResponse.redirect(url, 308);
}

// Every request except Next.js build files: the host check (4) applies to
// all of them; everything else returns quickly when it doesn't apply.
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
