/**
 * Instagram and X (Twitter) embeds.
 *
 * We embed the platforms' own iframe players directly instead of loading
 * their JavaScript (embed.js / widgets.js) on our pages. Only the exact
 * embed URLs below are allowed, so a pasted link can never turn into an
 * arbitrary iframe. Heights are reported by the iframes via postMessage
 * and applied by <EmbedResizer />.
 */

export type SocialProvider = "instagram" | "twitter";

export interface SocialEmbed {
  provider: SocialProvider;
  /** Canonical public link (for "view on…" and storing). */
  url: string;
  /** iframe src. */
  src: string;
}

const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com", "m.instagram.com"]);
const TWITTER_HOSTS = new Set([
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
  "x.com",
  "www.x.com",
  "mobile.x.com",
]);

const INSTAGRAM_ID = "[A-Za-z0-9_-]{5,40}";

/** Parses a pasted Instagram post/reel or X/Twitter post link. */
export function parseSocialUrl(raw: string): SocialEmbed | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();

  if (INSTAGRAM_HOSTS.has(host)) {
    // /p/ID, /reel/ID, /reels/ID, /tv/ID, optionally prefixed by /username
    const m = url.pathname.match(new RegExp(`^/(?:[A-Za-z0-9._]+/)?(p|reels?|tv)/(${INSTAGRAM_ID})/?`));
    if (!m) return null;
    const kind = m[1] === "reels" ? "reel" : m[1];
    const id = m[2];
    return {
      provider: "instagram",
      url: `https://www.instagram.com/${kind}/${id}/`,
      src: `https://www.instagram.com/${kind}/${id}/embed/captioned/`,
    };
  }

  if (TWITTER_HOSTS.has(host)) {
    // /user/status/ID or /i/web/status/ID (+ optional /photo/1 etc.)
    const m = url.pathname.match(/^\/(?:[A-Za-z0-9_]{1,30}|i\/web|i)\/status(?:es)?\/(\d{1,25})(?:\/|$)/);
    if (!m) return null;
    const id = m[1];
    return {
      provider: "twitter",
      url: `https://x.com/i/web/status/${id}`,
      src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`,
    };
  }

  return null;
}

const SOCIAL_SRC_PATTERNS: RegExp[] = [
  new RegExp(`^https://www\\.instagram\\.com/(p|reel|tv)/${INSTAGRAM_ID}/embed/(captioned/)?$`),
  /^https:\/\/platform\.twitter\.com\/embed\/Tweet\.html\?id=\d{1,25}(&dnt=true)?$/,
];

/** All iframe sources allowed in article HTML (video players + social). */
const IFRAME_SRC_PATTERNS: RegExp[] = [
  /^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\/[A-Za-z0-9_-]{6,20}(\?[\w=&%.-]*)?$/,
  /^https:\/\/player\.vimeo\.com\/video\/\d+(\?[\w=&%.-]*)?$/,
  ...SOCIAL_SRC_PATTERNS,
];

export function isAllowedSocialSrc(src: string | null | undefined): src is string {
  return !!src && SOCIAL_SRC_PATTERNS.some((re) => re.test(src));
}

export function isAllowedIframeSrc(src: string | null | undefined): boolean {
  return !!src && IFRAME_SRC_PATTERNS.some((re) => re.test(src));
}

/** Origins whose resize messages we trust (exact match). */
export const EMBED_MESSAGE_ORIGINS = ["https://www.instagram.com", "https://platform.twitter.com"];

export const SOCIAL_IFRAME_HOSTS = ["www.instagram.com", "platform.twitter.com"];

export const SOCIAL_LABEL: Record<SocialProvider, string> = {
  instagram: "Instagram post",
  twitter: "X (Twitter) post",
};

/** Initial heights before the iframe reports its real size. */
export const SOCIAL_DEFAULT_HEIGHT: Record<SocialProvider, number> = {
  instagram: 640,
  twitter: 360,
};
