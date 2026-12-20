"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/data/mock-news";
import {
  createCmsArticle,
  fetchCmsAuthors,
  updateCmsArticle,
} from "@/lib/firestore-cms";
import {
  estimateReadingTimeMinutes,
  paragraphsToHtml,
  sanitizeArticleHtml,
  slugifyHeadline,
} from "@/lib/sanitize-html";
import {
  Article,
  ArticleInput,
  ArticleStatus,
  AuthorProfile,
  CategorySlug,
} from "@/types/news";
import { RichTextEditor } from "@/components/admin/RichTextEditorLazy";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { EmbedResizer } from "@/components/EmbedResizer";
import { StatusBadge, btnPrimary, btnSecondary } from "@/components/admin/ui";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { canPublish } from "@/lib/team";
import {
  HASHTAG_LIMITS,
  KEYWORD_LIMITS,
  parseHashtags,
  parseKeywords,
} from "@/lib/seo-terms";
import { BoltIcon, LayersIcon, StarIcon, TrendingIcon } from "@/components/admin/icons";
import {
  displayStatus,
  publishTimeMs,
  toLocalInputValue,
} from "@/lib/article-schedule";
import { SUMMARY_MAX_WORDS, SUMMARY_TARGET_WORDS, summaryWordCount } from "@/lib/summary";

const SEO_TITLE_LIMIT = 60;
const SEO_DESCRIPTION_LIMIT = 160;

const PRESET_ILLUSTRATIONS = [
  { label: "Clean Energy Grid", url: "/images/articles/energy-grid.svg" },
  { label: "AI & Silicon Chips", url: "/images/articles/ai-chips.svg" },
  { label: "Global Markets", url: "/images/articles/global-markets.svg" },
  { label: "Deep Space", url: "/images/articles/deep-space.svg" },
  { label: "Diplomacy & Policy", url: "/images/articles/diplomacy-hall.svg" },
  { label: "High-Speed Transit", url: "/images/articles/urban-transit.svg" },
  { label: "Cinema & Culture", url: "/images/articles/modern-cinema.svg" },
  { label: "Stadium Floodlights", url: "/images/articles/stadium-lights.svg" },
];

type ViewMode = "write" | "split" | "preview";

interface ArticleEditorFormProps {
  mode: "create" | "edit";
  existingArticle?: Article;
}

export function ArticleEditorForm({
  mode,
  existingArticle,
}: ArticleEditorFormProps) {
  const router = useRouter();

  const initialBodyHtml = existingArticle
    ? existingArticle.contentHtml ||
      paragraphsToHtml(existingArticle.content, existingArticle.pullQuote)
    : "<p>DATELINE — Begin your lead paragraph with the essential facts of the report.</p><h2>Key Developments</h2><p>Add background context, data points, and correspondent analysis here.</p><blockquote>Highlight a compelling quote from an interview or primary document.</blockquote>";

  const [viewMode, setViewMode] = useState<ViewMode>("write");
  const [title, setTitle] = useState(existingArticle?.title ?? "");
  const [slug, setSlug] = useState(existingArticle?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(existingArticle)
  );
  const [subtitle, setSubtitle] = useState(existingArticle?.subtitle ?? "");
  const [excerpt, setExcerpt] = useState(existingArticle?.excerpt ?? "");
  const [summary, setSummary] = useState(existingArticle?.summary ?? "");
  const [contentHtml, setContentHtml] = useState(initialBodyHtml);
  const [category, setCategory] = useState<CategorySlug>(
    existingArticle?.category ?? "entertainment"
  );
  const [imageUrl, setImageUrl] = useState(
    existingArticle?.imageUrl ?? PRESET_ILLUSTRATIONS[0].url
  );
  const [imageCaption, setImageCaption] = useState(
    existingArticle?.imageCaption ??
      "Editorial illustration for The Unfiltered Manch."
  );
  const [authorName, setAuthorName] = useState(
    existingArticle?.author.name ?? "Editorial Desk"
  );
  const [authorRole, setAuthorRole] = useState(
    existingArticle?.author.role ?? "Staff"
  );
  const [authorBio, setAuthorBio] = useState(existingArticle?.author.bio ?? "");
  const [authorPhotoUrl, setAuthorPhotoUrl] = useState(
    existingArticle?.author.photoUrl ?? ""
  );
  // Managed author profiles (Admin › Authors). authorId = selected slug.
  const [authors, setAuthors] = useState<AuthorProfile[]>([]);
  const [authorId, setAuthorId] = useState(existingArticle?.author.id ?? "");
  const isManagedAuthor = authors.some((a) => a.slug === authorId);

  const applyAuthor = (profile: AuthorProfile) => {
    setAuthorId(profile.slug);
    setAuthorName(profile.name);
    setAuthorRole(profile.role);
    setAuthorBio(profile.bio);
    setAuthorPhotoUrl(profile.photoUrl ?? "");
  };

  useEffect(() => {
    let cancelled = false;
    fetchCmsAuthors()
      .then((list) => {
        if (cancelled) return;
        setAuthors(list);
        const current = list.find((a) => a.slug === existingArticle?.author.id);
        // New story: default to the first writer on the team.
        if (current) applyAuthor(current);
        else if (!existingArticle && list[0]) applyAuthor(list[0]);
      })
      .catch(() => {
        // No profiles available (e.g. local preview): custom byline only.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);
  const [tagsInput, setTagsInput] = useState(
    existingArticle?.tags.join(", ") ?? "Breaking, Analysis"
  );

  const [isFeaturedHero, setIsFeaturedHero] = useState(
    Boolean(existingArticle?.isFeaturedHero)
  );
  const [isSubHero, setIsSubHero] = useState(
    Boolean(existingArticle?.isSubHero)
  );
  const [isBreaking, setIsBreaking] = useState(
    Boolean(existingArticle?.isBreaking)
  );
  const [isTrending, setIsTrending] = useState(
    Boolean(existingArticle?.isTrending)
  );

  // Publish time: prefilled for already-published stories; empty means
  // "publish now" when the story is published.
  const [publishAtLocal, setPublishAtLocal] = useState(
    existingArticle && (existingArticle.status ?? "published") === "published"
      ? toLocalInputValue(publishTimeMs(existingArticle))
      : ""
  );
  const [seoTitle, setSeoTitle] = useState(existingArticle?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    existingArticle?.seoDescription ?? ""
  );
  const [keywordsInput, setKeywordsInput] = useState(
    existingArticle?.seoKeywords?.join(", ") ?? ""
  );
  const [hashtagsInput, setHashtagsInput] = useState(
    existingArticle?.hashtags?.map((t) => `#${t}`).join(" ") ?? ""
  );
  const parsedKeywords = parseKeywords(keywordsInput);
  const parsedHashtags = parseHashtags(hashtagsInput);

  const publishAtMs = publishAtLocal ? Date.parse(publishAtLocal) : NaN;
  // eslint-disable-next-line react-hooks/purity -- render-time clock is fine for a hint
  const isFutureSchedule = !Number.isNaN(publishAtMs) && publishAtMs > Date.now();

  const [savingStatus, setSavingStatus] = useState<ArticleStatus | null>(null);
  const { user } = useAdminAuth();
  // Writers save drafts only; an editor or owner publishes (rules enforce it).
  const mayPublish = canPublish(user?.role);
  const lockedForWriter =
    !mayPublish && Boolean(existingArticle) && (existingArticle?.status ?? "published") !== "draft";
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugifyHeadline(nextTitle));
    }
  };

  const handleSave = async (targetStatus: ArticleStatus) => {
    setError(null);
    const finalSlug = slugifyHeadline(slug || title);

    if (!title.trim()) {
      setError("Please enter an article headline.");
      return;
    }
    if (!finalSlug) {
      setError("Please provide a valid URL slug.");
      return;
    }
    if (!subtitle.trim()) {
      setError("Please enter a subtitle / deck summary.");
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload: ArticleInput = {
      slug: finalSlug,
      title: title.trim(),
      subtitle: subtitle.trim(),
      excerpt: excerpt.trim(),
      summary: summary.trim(),
      contentHtml,
      category,
      authorId: isManagedAuthor ? authorId : undefined,
      authorPhotoUrl: isManagedAuthor ? authorPhotoUrl : undefined,
      authorName,
      authorRole,
      authorBio,
      status: targetStatus,
      publishAt: Number.isNaN(publishAtMs)
        ? undefined
        : new Date(publishAtMs).toISOString(),
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoKeywords: parsedKeywords,
      hashtags: parsedHashtags,
      readingTimeMinutes: estimateReadingTimeMinutes(contentHtml),
      imageUrl: imageUrl.trim() || PRESET_ILLUSTRATIONS[0].url,
      imageCaption: imageCaption.trim(),
      tags,
      isFeaturedHero,
      isSubHero,
      isBreaking,
      isTrending,
    };

    setSavingStatus(targetStatus);
    try {
      if (mode === "edit" && existingArticle) {
        await updateCmsArticle(existingArticle.id, payload);
      } else {
        await createCmsArticle(payload);
      }
      router.push("/admin/articles");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save article.");
    } finally {
      setSavingStatus(null);
    }
  };

  const previewHtml = sanitizeArticleHtml(contentHtml);
  const previewTags = tagsInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const previewReadingTime = estimateReadingTimeMinutes(contentHtml);

  const renderLivePreview = () => (
    <div className="rounded-xs border border-stone-300 bg-[#faf9f6] p-6 sm:p-8">
      <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-2 text-[11px] font-mono uppercase tracking-wider text-stone-500">
        <span>Live Broadsheet Preview</span>
        <span>/{slug || "story-slug"}</span>
      </div>

      <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
        {CATEGORIES.find((c) => c.slug === category)?.name ?? category}
      </p>

      <h1 className="mt-2 font-editorial text-2xl sm:text-4xl font-bold leading-tight text-stone-950">
        {title.trim() || "Your Headline Will Appear Here"}
      </h1>

      <p className="mt-3 text-base sm:text-lg leading-relaxed text-stone-600">
        {subtitle.trim() ||
          "Your deck subtitle summarizes the core stakes of the story."}
      </p>

      {summary.trim() && (
        <div className="mt-4 border-l-4 border-brand-500 bg-stone-50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-700">In short</p>
          <p className="mt-1 text-sm leading-relaxed text-stone-800">{summary.trim()}</p>
        </div>
      )}

      <div className="mt-4 flex items-center gap-3 border-b border-stone-200 pb-4 text-xs text-stone-500">
        <span className="font-bold text-stone-900">
          By {authorName.trim() || "Editorial Desk"}
        </span>
        <span>·</span>
        <span>{previewReadingTime} min read</span>
      </div>

      {imageUrl && (
        <figure className="my-6">
          <div className="relative aspect-16/9 w-full overflow-hidden rounded-xs border border-stone-200 bg-stone-900">
            <Image
              src={imageUrl}
              alt={imageCaption || "Preview cover"}
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 600px"
              className="object-cover"
            />
          </div>
          {imageCaption && (
            <figcaption className="mt-2 text-xs text-stone-500">
              {imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      <div
        className="editorial-prose mt-6"
        dangerouslySetInnerHTML={{ __html: previewHtml }}
      />

      {previewTags.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-1.5 border-t border-stone-200 pt-4">
          {previewTags.map((tag) => (
            <span
              key={tag}
              className="rounded-xs border border-stone-300 bg-white px-2 py-0.5 text-xs text-stone-700"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  // The formatting toolbar sticks under this action bar, whose height
  // changes when it wraps on narrow screens: keep the offset in sync.
  const actionBarRef = useRef<HTMLDivElement>(null);
  const [actionBarH, setActionBarH] = useState(64);
  useEffect(() => {
    const bar = actionBarRef.current;
    if (!bar) return;
    const sync = () => setActionBarH(Math.ceil(bar.getBoundingClientRect().height));
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="space-y-6"
      style={{ "--editor-sticky-top": `calc(var(--admin-header-h, 3.4375rem) + ${actionBarH}px)` } as React.CSSProperties}
    >
      <EmbedResizer />
      {/* Sticky Studio Action Bar (the formatting toolbar sticks just below it) */}
      <div ref={actionBarRef} className="sticky top-[var(--admin-header-h,3.4375rem)] z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/articles"
            className="text-xs font-semibold text-stone-500 hover:text-stone-950"
          >
            ← Articles
          </Link>
          <span className="text-stone-300">|</span>
          <h1 className="font-editorial text-lg sm:text-xl font-bold text-stone-950">
            {mode === "create" ? "New story" : "Edit story"}
          </h1>
          {existingArticle && (
            <StatusBadge status={displayStatus(existingArticle)} />
          )}
        </div>

        {/* View Mode Switcher + Save Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xs border border-stone-300 bg-stone-100 p-0.5 text-xs">
            {(
              [
                { id: "write", label: "Editor" },
                { id: "split", label: "Split View" },
                { id: "preview", label: "Live Preview" },
              ] as { id: ViewMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded-xs px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                  viewMode === tab.id
                    ? "bg-white text-stone-950 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={savingStatus !== null || lockedForWriter}
            onClick={() => handleSave("draft")}
            className={mayPublish ? btnSecondary : btnPrimary}
          >
            {savingStatus === "draft" ? "Saving..." : "Save Draft"}
          </button>

          {mayPublish && (
          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => handleSave("published")}
            className={btnPrimary}
          >
            {savingStatus === "published"
              ? isFutureSchedule
                ? "Scheduling..."
                : "Publishing..."
              : isFutureSchedule
              ? "Schedule"
              : mode === "edit" &&
                (existingArticle?.status ?? "published") === "published"
              ? "Update Published"
              : "Publish Live"}
          </button>
          )}
        </div>
      </div>

      {!mayPublish && (
        <div className="rounded-md border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
          {lockedForWriter
            ? "This story is live or scheduled. Only an editor or owner can change it. You can duplicate it as a draft from the Articles page."
            : "As a writer you save drafts. An editor or owner reviews and publishes them."}
        </div>
      )}

      {error && (
        <div className="rounded-xs border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {viewMode === "preview" ? (
        <div className="mx-auto max-w-4xl">{renderLivePreview()}</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Writing Column */}
          <div
            className={
              viewMode === "split"
                ? "lg:col-span-6 space-y-5"
                : "lg:col-span-8 space-y-5"
            }
          >
            <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-4">
              <div>
                <label
                  htmlFor="story-title"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Headline
                </label>
                <input
                  id="story-title"
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Enter a clear, commanding broadsheet headline..."
                  className="mt-1.5 w-full rounded-xs border border-stone-300 px-3.5 py-2.5 font-editorial text-xl font-bold text-stone-950 placeholder-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="story-slug"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  URL Slug
                </label>
                <div className="mt-1 flex items-center rounded-xs border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-mono text-stone-600">
                  <span className="text-stone-400">/article/</span>
                  <input
                    id="story-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="url-friendly-story-slug"
                    className="ml-0.5 flex-1 bg-transparent text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="story-subtitle"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Subtitle / Deck
                </label>
                <textarea
                  id="story-subtitle"
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="One or two sentences framing the significance of the report..."
                  className="mt-1.5 w-full rounded-xs border border-stone-300 px-3.5 py-2 text-sm text-stone-800 placeholder-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>

            {/* In-short summary (shown under the headline on the story page) */}
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label
                  htmlFor="story-summary"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600"
                >
                  Summary <span className="font-normal normal-case tracking-normal text-stone-400">(about {SUMMARY_TARGET_WORDS} words, shown under the headline)</span>
                </label>
                <WordCount value={summary} />
              </div>
              <textarea
                id="story-summary"
                rows={5}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                aria-describedby="story-summary-hint"
                placeholder="The story in short: what happened, who it affects, and what happens next."
                className="mt-1.5 w-full rounded-xs border border-stone-300 px-3.5 py-2 text-sm leading-relaxed text-stone-800 placeholder-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <p id="story-summary-hint" className="mt-1 text-xs text-stone-500">
                Plain text. Leave empty to show no summary box. Anything past {SUMMARY_MAX_WORDS} words is cut when you save.
              </p>
            </div>

            {/* Rich Text WYSIWYG */}
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                Story Body
              </p>
              <RichTextEditor
                initialHtml={initialBodyHtml}
                editorKey={existingArticle?.id ?? "new-article"}
                onChange={setContentHtml}
              />
            </div>

            {/* Card Excerpt */}
            <div className="rounded-lg border border-stone-200 bg-white p-5">
              <label
                htmlFor="story-excerpt"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600"
              >
                Front-Page Card Excerpt &amp; SEO Description{" "}
                <span className="font-normal text-stone-400">
                  (Optional — auto-filled from lead paragraph if blank)
                </span>
              </label>
              <textarea
                id="story-excerpt"
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise summary displayed on homepage and section cards..."
                className="mt-1.5 w-full rounded-xs border border-stone-300 px-3.5 py-2 text-sm text-stone-800 placeholder-stone-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          {/* Right Column: Live Split Preview OR Publishing Settings */}
          {viewMode === "split" ? (
            <div className="lg:col-span-6 space-y-5">{renderLivePreview()}</div>
          ) : (
            <aside className="lg:col-span-4 space-y-5">
              {/* Publishing schedule */}
              <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-200 pb-2">
                  Publishing
                </h2>
                <div>
                  <label
                    htmlFor="publish-at"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Publish date &amp; time{" "}
                    <span className="font-normal text-stone-400">(your local time)</span>
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="publish-at"
                      type="datetime-local"
                      value={publishAtLocal}
                      onChange={(e) => setPublishAtLocal(e.target.value)}
                      className="w-full rounded-xs border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    {publishAtLocal && (
                      <button
                        type="button"
                        onClick={() => setPublishAtLocal("")}
                        className="shrink-0 rounded-xs border border-stone-300 px-2.5 text-xs font-semibold text-stone-600 hover:border-stone-900 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <p
                  className={`rounded-xs px-3 py-2 text-xs ${
                    isFutureSchedule
                      ? "border border-sky-200 bg-sky-50 text-sky-800"
                      : "bg-stone-50 text-stone-600"
                  }`}
                >
                  {isFutureSchedule
                    ? `Scheduled: goes live ${new Date(publishAtMs).toLocaleString()} (appears on the site within ~15 minutes of that time). Readers can't see it before then.`
                    : publishAtLocal
                    ? "This date is in the past, so the story goes live immediately with this date."
                    : "Leave empty to publish immediately. Pick a future time to schedule."}
                </p>
              </div>

              {/* Search & social */}
              <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-200 pb-2">
                  Search &amp; Social (SEO)
                </h2>
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="seo-title"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      SEO title
                    </label>
                    <CharCount value={seoTitle} limit={SEO_TITLE_LIMIT} />
                  </div>
                  <input
                    id="seo-title"
                    type="text"
                    maxLength={120}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || "Defaults to the headline"}
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="seo-description"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Meta description
                    </label>
                    <CharCount value={seoDescription} limit={SEO_DESCRIPTION_LIMIT} />
                  </div>
                  <textarea
                    id="seo-description"
                    rows={3}
                    maxLength={320}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder={excerpt || subtitle || "Defaults to the card excerpt"}
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="seo-keywords"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Keywords
                    </label>
                    <span className="text-[11px] tabular-nums text-stone-500">
                      {parsedKeywords.length}/{KEYWORD_LIMITS.max}
                    </span>
                  </div>
                  <input
                    id="seo-keywords"
                    type="text"
                    value={keywordsInput}
                    onChange={(e) => setKeywordsInput(e.target.value)}
                    placeholder="e.g. Union Budget 2027, income tax, GST"
                    aria-describedby="seo-keywords-help"
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                  <p id="seo-keywords-help" className="mt-1 text-[11px] text-stone-500">
                    Separate with commas. Phrases people search for; used in search data for this story.
                  </p>
                  {parsedKeywords.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {parsedKeywords.map((k) => (
                        <span key={k} className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-700">
                          {k}
                        </span>
                      ))}
                    </div>
                  )}
                  {tagsInput.trim() && parsedKeywords.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setKeywordsInput(tagsInput)}
                      className="mt-1 text-[11px] font-semibold text-brand-700 hover:underline cursor-pointer"
                    >
                      Use topic tags as keywords
                    </button>
                  )}
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="seo-hashtags"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Hashtags
                    </label>
                    <span className="text-[11px] tabular-nums text-stone-500">
                      {parsedHashtags.length}/{HASHTAG_LIMITS.max}
                    </span>
                  </div>
                  <input
                    id="seo-hashtags"
                    type="text"
                    value={hashtagsInput}
                    onChange={(e) => setHashtagsInput(e.target.value)}
                    placeholder="#Budget2027 #बजट #Economy"
                    aria-describedby="seo-hashtags-help"
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                  <p id="seo-hashtags-help" className="mt-1 text-[11px] text-stone-500">
                    Separate with spaces or commas; the # is optional. Shown on the story and added when readers share it on X.
                  </p>
                  {parsedHashtags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {parsedHashtags.map((t) => (
                        <span key={t} className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="rounded-xs border border-stone-200 bg-stone-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    Google preview
                  </p>
                  <p className="mt-1 truncate text-[11px] text-emerald-800">
                    /article/{slug || "story-slug"}
                  </p>
                  <p className="truncate text-sm font-medium text-blue-800">
                    {seoTitle.trim() || title.trim() || "Your headline"}
                  </p>
                  <p className="line-clamp-2 text-xs text-stone-600">
                    {seoDescription.trim() ||
                      excerpt.trim() ||
                      subtitle.trim() ||
                      "Your meta description appears here."}
                  </p>
                </div>
              </div>

              {/* Desk & Placements */}
              <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-200 pb-2">
                  Desk &amp; Placement
                </h2>

                <div>
                  <label
                    htmlFor="story-category"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Editorial Desk
                  </label>
                  <select
                    id="story-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as CategorySlug)
                    }
                    className="mt-1 w-full rounded-xs border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2.5 pt-1 text-sm">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFeaturedHero}
                      onChange={(e) => setIsFeaturedHero(e.target.checked)}
                      className="mt-1 accent-brand-600"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-stone-900">
                        <StarIcon className="mr-1 inline h-3.5 w-3.5 text-brand-600" />Featured
                      </strong>
                      <span className="text-xs text-stone-500">
                        Rotates in the big top slot on the home page (up to 4; the oldest drops off)
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSubHero}
                      onChange={(e) => setIsSubHero(e.target.checked)}
                      className="mt-1 accent-stone-900"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-stone-900">
                        <LayersIcon className="mr-1 inline h-3.5 w-3.5" />Side story
                      </strong>
                      <span className="text-xs text-stone-500">
                        The second big card next to the lead story
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBreaking}
                      onChange={(e) => setIsBreaking(e.target.checked)}
                      className="mt-1 accent-amber-600"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-stone-900">
                        <BoltIcon className="mr-1 inline h-3.5 w-3.5 text-brand-700" />Breaking ticker
                      </strong>
                      <span className="text-xs text-stone-500">
                        Scrolls in the breaking-news bar at the top
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isTrending}
                      onChange={(e) => setIsTrending(e.target.checked)}
                      className="mt-1 accent-stone-900"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-stone-900">
                        <TrendingIcon className="mr-1 inline h-3.5 w-3.5 text-sky-700" />Trending
                      </strong>
                      <span className="text-xs text-stone-500">
                        Featured in the In Focus row on the home page
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              {/* Cover Art & Caption */}
              <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-200 pb-2">
                  Cover Visual
                </h2>

                {imageUrl && (
                  <div className="relative aspect-16/9 w-full overflow-hidden rounded-xs border border-stone-200 bg-stone-900">
                    <Image
                      src={imageUrl}
                      alt="Selected cover preview"
                      fill
                      unoptimized
                      sizes="360px"
                      className="object-cover"
                    />
                  </div>
                )}

                <ImageUploadButton
                  label="Upload cover image"
                  onUploaded={(url) => setImageUrl(url)}
                />

                <div>
                  <label
                    htmlFor="preset-cover"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Editorial Illustration Library
                  </label>
                  <select
                    id="preset-cover"
                    value={
                      PRESET_ILLUSTRATIONS.some((p) => p.url === imageUrl)
                        ? imageUrl
                        : "custom"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "custom") {
                        setImageUrl(e.target.value);
                      }
                    }}
                    className="mt-1 w-full rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {PRESET_ILLUSTRATIONS.map((item) => (
                      <option key={item.url} value={item.url}>
                        {item.label}
                      </option>
                    ))}
                    <option value="custom">Custom Image URL</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="story-image-url"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Image URL
                  </label>
                  <input
                    id="story-image-url"
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or /images/articles/..."
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs font-mono text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="story-image-caption"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Caption &amp; Credit
                  </label>
                  <input
                    id="story-image-caption"
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Author & Tags */}
              <div className="rounded-lg border border-stone-200 bg-white p-5 space-y-3.5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-900 border-b border-stone-200 pb-2">
                  Byline &amp; Topics
                </h2>

                <div>
                  <label htmlFor="author-select" className="block text-xs font-semibold text-stone-700">
                    Author
                  </label>
                  <select
                    id="author-select"
                    value={isManagedAuthor ? authorId : "__custom__"}
                    onChange={(e) => {
                      const profile = authors.find((a) => a.slug === e.target.value);
                      if (profile) applyAuthor(profile);
                      else {
                        setAuthorId("");
                        setAuthorPhotoUrl("");
                      }
                    }}
                    className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {authors.map((a) => (
                      <option key={a.slug} value={a.slug}>
                        {a.name}
                        {a.role ? ` — ${a.role}` : ""}
                      </option>
                    ))}
                    <option value="__custom__">Custom byline (guest / one-off)…</option>
                  </select>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {isManagedAuthor ? (
                      <>
                        Name, photo and bio come from the author profile.{" "}
                        <Link href={`/admin/authors/${authorId}/edit`} target="_blank" className="font-semibold text-brand-700 hover:underline">
                          Edit profile
                        </Link>
                      </>
                    ) : (
                      <>
                        Not linked to a profile.{" "}
                        <Link href="/admin/authors/new" target="_blank" className="font-semibold text-brand-700 hover:underline">
                          Add an author
                        </Link>
                      </>
                    )}
                  </p>
                </div>

                {!isManagedAuthor && (
                  <>
                    <div>
                      <label htmlFor="author-name" className="block text-xs font-semibold text-stone-700">
                        Byline name
                      </label>
                      <input
                        id="author-name"
                        type="text"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="author-role" className="block text-xs font-semibold text-stone-700">
                        Role / beat
                      </label>
                      <input
                        id="author-role"
                        type="text"
                        value={authorRole}
                        onChange={(e) => setAuthorRole(e.target.value)}
                        className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                    <div>
                      <label htmlFor="author-bio" className="block text-xs font-semibold text-stone-700">
                        Short bio
                      </label>
                      <textarea
                        id="author-bio"
                        rows={2}
                        value={authorBio}
                        onChange={(e) => setAuthorBio(e.target.value)}
                        className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs text-stone-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="story-tags"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Topic Tags (comma-separated)
                  </label>
                  <input
                    id="story-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Clean Energy, Geopolitics, Summit"
                    className="mt-1 w-full rounded-xs border border-stone-300 px-3 py-1.5 text-xs text-stone-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

function WordCount({ value }: { value: string }) {
  const n = summaryWordCount(value);
  const tone =
    n > SUMMARY_MAX_WORDS ? "text-red-600" : n > SUMMARY_TARGET_WORDS * 1.2 ? "text-amber-600" : n >= SUMMARY_TARGET_WORDS * 0.6 ? "text-emerald-700" : "text-stone-400";
  return (
    <span className={`shrink-0 font-mono text-[10px] ${tone}`} aria-live="polite">
      {n}/{SUMMARY_TARGET_WORDS} words
    </span>
  );
}

function CharCount({ value, limit }: { value: string; limit: number }) {
  const n = value.trim().length;
  return (
    <span
      className={`font-mono text-[10px] ${
        n > limit ? "text-red-600" : n > limit * 0.85 ? "text-amber-600" : "text-stone-400"
      }`}
    >
      {n}/{limit}
    </span>
  );
}
