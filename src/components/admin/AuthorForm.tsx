"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveCmsAuthor } from "@/lib/firestore-cms";
import {
  AUTHOR_LIMITS,
  AUTHOR_SLUG_PATTERN,
  SOCIAL_NETWORKS,
  normalizeSocialUrl,
} from "@/lib/authors";
import { slugifyHeadline } from "@/lib/sanitize-html";
import { AuthorProfile, SocialNetwork } from "@/types/news";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { Notice, btnPrimary, btnSecondary, card, inputBase } from "@/components/admin/ui";

interface AuthorFormProps {
  mode: "create" | "edit";
  initial?: Partial<AuthorProfile>;
}

const label = "block text-sm font-medium text-stone-700";

export function AuthorForm({ mode, initial }: AuthorFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.slug));
  const [role, setRole] = useState(initial?.role ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(initial?.photoUrl ?? "");
  const [social, setSocial] = useState<Partial<Record<SocialNetwork, string>>>(initial?.social ?? {});
  const [socialErrors, setSocialErrors] = useState<Partial<Record<SocialNetwork, string>>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onName = (value: string) => {
    setName(value);
    if (mode === "create" && !slugEdited) setSlug(slugifyHeadline(value));
  };

  const handleSave = async () => {
    setError(null);
    if (!name.trim()) return setError("Please enter the author's name.");
    if (!AUTHOR_SLUG_PATTERN.test(slug)) {
      return setError(
        "Please set the profile address using English letters, numbers and hyphens (e.g. ravi-sharma). Hindi names need this typed in."
      );
    }
    if (photoUrl && !/^(https:\/\/|\/[^/])/.test(photoUrl)) {
      return setError("The photo must be an uploaded image or an https:// link.");
    }

    const cleaned: Partial<Record<SocialNetwork, string>> = {};
    const errors: Partial<Record<SocialNetwork, string>> = {};
    for (const net of SOCIAL_NETWORKS) {
      const result = normalizeSocialUrl(net.key, social[net.key] ?? "");
      if (result === null) errors[net.key] = `Not a valid ${net.label} link.`;
      else if (result) cleaned[net.key] = result;
    }
    setSocialErrors(errors);
    if (Object.keys(errors).length > 0) return setError("Please fix the highlighted links.");

    setSaving(true);
    try {
      // Also refreshes the byline on all of this author's articles.
      await saveCmsAuthor(
        { slug, name, role, bio, photoUrl: photoUrl || undefined, social: cleaned },
        mode
      );
      router.push("/admin/authors");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save author.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/authors" className="text-sm font-medium text-stone-500 hover:text-stone-900">
            ← Authors
          </Link>
          <h1 className="font-editorial text-2xl font-bold text-ink-900">
            {mode === "create" ? "Add author" : `Edit ${initial?.name ?? "author"}`}
          </h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/authors" className={btnSecondary}>
            Cancel
          </Link>
          <button type="button" onClick={handleSave} disabled={saving} className={btnPrimary}>
            {saving ? "Saving…" : "Save author"}
          </button>
        </div>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={`${card} space-y-4 p-5 lg:col-span-2`}>
          <div>
            <label htmlFor="author-name" className={label}>Name</label>
            <input id="author-name" value={name} maxLength={AUTHOR_LIMITS.name} onChange={(e) => onName(e.target.value)} className={`${inputBase} mt-1`} placeholder="e.g. Ravi Sharma / रवि शर्मा" />
          </div>
          <div>
            <label htmlFor="author-slug" className={label}>
              Profile address
            </label>
            <div className="mt-1 flex items-center rounded-md border border-stone-300 bg-stone-50 pl-3 text-sm">
              <span className="text-stone-500">/author/</span>
              <input
                id="author-slug"
                value={slug}
                disabled={mode === "edit"}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                className="w-full bg-transparent px-1 py-2 font-mono text-stone-900 focus:outline-none disabled:text-stone-500"
                placeholder="ravi-sharma"
              />
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {mode === "edit" ? "The address can't change after creation (links would break)." : "English letters, numbers and hyphens."}
            </p>
          </div>
          <div>
            <label htmlFor="author-role" className={label}>Role / beat</label>
            <input id="author-role" value={role} maxLength={AUTHOR_LIMITS.role} onChange={(e) => setRole(e.target.value)} className={`${inputBase} mt-1`} placeholder="e.g. Senior Political Correspondent" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="author-bio" className={label}>Bio</label>
              <span className="font-mono text-xs text-stone-400">{bio.length}/{AUTHOR_LIMITS.bio}</span>
            </div>
            <textarea id="author-bio" rows={7} value={bio} maxLength={AUTHOR_LIMITS.bio} onChange={(e) => setBio(e.target.value)} className={`${inputBase} mt-1`} placeholder="Who they are, what they cover, experience and awards…" />
          </div>
        </div>

        <div className="space-y-6">
          <div className={`${card} space-y-3 p-5`}>
            <h2 className="text-sm font-semibold text-ink-900">Photo</h2>
            <div className="flex items-center gap-3">
              <AuthorAvatar name={name || "?"} photoUrl={photoUrl || undefined} size="md" />
              {photoUrl && (
                <button type="button" onClick={() => setPhotoUrl("")} className="text-xs font-semibold text-red-600 hover:underline cursor-pointer">
                  Remove photo
                </button>
              )}
            </div>
            <ImageUploadButton label="Upload photo" onUploaded={setPhotoUrl} />
            <p className="text-xs text-stone-500">A square head-and-shoulders photo works best.</p>
          </div>

          <div className={`${card} space-y-3 p-5`}>
            <h2 className="text-sm font-semibold text-ink-900">Social links</h2>
            {SOCIAL_NETWORKS.map((net) => (
              <div key={net.key}>
                <label htmlFor={`social-${net.key}`} className="block text-xs font-medium text-stone-600">
                  {net.label}
                </label>
                <input
                  id={`social-${net.key}`}
                  type="url"
                  inputMode="url"
                  value={social[net.key] ?? ""}
                  onChange={(e) => setSocial((s) => ({ ...s, [net.key]: e.target.value }))}
                  placeholder={net.placeholder}
                  aria-invalid={Boolean(socialErrors[net.key])}
                  className={`${inputBase} mt-1 ${socialErrors[net.key] ? "border-red-400" : ""}`}
                />
                {socialErrors[net.key] && <p className="mt-1 text-xs text-red-700">{socialErrors[net.key]}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
