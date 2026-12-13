import type { Author, AuthorProfile, SocialNetwork } from "@/types/news";

export const AUTHOR_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const AUTHOR_LIMITS = { name: 120, role: 200, bio: 3000, url: 300 } as const;

export const SOCIAL_NETWORKS: {
  key: SocialNetwork;
  label: string;
  hosts: string[];
  placeholder: string;
}[] = [
  { key: "x", label: "X (Twitter)", hosts: ["x.com", "twitter.com"], placeholder: "https://x.com/username" },
  { key: "instagram", label: "Instagram", hosts: ["instagram.com"], placeholder: "https://instagram.com/username" },
  { key: "facebook", label: "Facebook", hosts: ["facebook.com", "fb.com"], placeholder: "https://facebook.com/username" },
  { key: "linkedin", label: "LinkedIn", hosts: ["linkedin.com"], placeholder: "https://linkedin.com/in/username" },
  { key: "youtube", label: "YouTube", hosts: ["youtube.com"], placeholder: "https://youtube.com/@channel" },
  { key: "website", label: "Website", hosts: [], placeholder: "https://example.com" },
];

/**
 * Validates a profile link: https only, and for networks the host must be
 * that network (so "Instagram" can't point somewhere else). Returns the
 * normalized URL, "" for empty input, or null when invalid.
 */
export function normalizeSocialUrl(network: SocialNetwork, raw: string): string | null {
  const value = raw.trim();
  if (!value) return "";
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  url.protocol = "https:";
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m|mobile)\./, "");
  const net = SOCIAL_NETWORKS.find((n) => n.key === network);
  if (!net) return null;
  if (net.hosts.length > 0 && !net.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return null;
  if (!host.includes(".")) return null;
  const out = url.toString();
  return out.length <= AUTHOR_LIMITS.url ? out : null;
}

export function authorInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => Array.from(part)[0]?.toUpperCase() ?? "")
      .join("") || "ED"
  );
}

/** Byline snapshot stored inside each article. */
export function profileToByline(profile: AuthorProfile): Author {
  const byline: Author = {
    id: profile.slug,
    name: profile.name,
    role: profile.role,
    bio: profile.bio,
    avatarInitials: authorInitials(profile.name),
  };
  if (profile.photoUrl) byline.photoUrl = profile.photoUrl;
  return byline;
}

/** Builds a profile from an article byline (for writers without a profile). */
export function bylineToProfile(author: Author): AuthorProfile {
  return {
    slug: author.id,
    name: author.name,
    role: author.role,
    bio: author.bio,
    photoUrl: author.photoUrl,
  };
}

export const authorPath = (author: Pick<Author, "id">) => `/author/${encodeURIComponent(author.id)}`;
