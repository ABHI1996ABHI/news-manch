import { NextResponse, type NextRequest } from "next/server";
import legacy from "@/data/wp-redirects.json";

/**
 * Old WordPress story addresses (theunfilteredmanch.com/<post-slug>/) move
 * permanently (308) to /article/<slug>, so search rankings and links already
 * shared on social media carry over to the new site. Runs before rendering,
 * so crawlers get a real redirect status, not a streamed page.
 */
const REDIRECTS: Record<string, string> = legacy;

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function proxy(request: NextRequest) {
  const segment = decode(request.nextUrl.pathname.replace(/^\/+|\/+$/g, "")).normalize("NFC");
  const target = REDIRECTS[segment];
  if (!target) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/article/${target}`;
  url.search = "";
  return NextResponse.redirect(url, 308);
}

// Only single-segment paths (WordPress post URLs); everything else skips the proxy.
export const config = {
  matcher: ["/:slug", "/:slug/"],
};
