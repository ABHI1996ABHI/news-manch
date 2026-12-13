// SEO keywords and social hashtags for articles (shared by editor + server).

export const KEYWORD_LIMITS = { max: 20, length: 60 };
export const HASHTAG_LIMITS = { max: 15, length: 50 };

function dedupe(items: string[], max: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLocaleLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

/** "budget 2027, GST , budget 2027" → ["budget 2027", "GST"] */
export function parseKeywords(input: string | string[] | undefined): string[] {
  const parts = Array.isArray(input) ? input : (input ?? "").split(/[,\n]/);
  return dedupe(
    parts.map((k) => k.replace(/\s+/g, " ").trim().slice(0, KEYWORD_LIMITS.length)),
    KEYWORD_LIMITS.max
  );
}

/**
 * "#Budget2027, #बजट Elections" → ["Budget2027", "बजट", "Elections"]
 * Stored without "#". Letters (any script, incl. Hindi marks), digits and _.
 */
export function parseHashtags(input: string | string[] | undefined): string[] {
  const parts = Array.isArray(input) ? input : (input ?? "").split(/[\s,]+/);
  return dedupe(
    parts.map((t) =>
      t
        .replace(/^#+/, "")
        .replace(/[^\p{L}\p{M}\p{N}_]/gu, "")
        .slice(0, HASHTAG_LIMITS.length)
    ),
    HASHTAG_LIMITS.max
  );
}
