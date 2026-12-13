"use client";

import { useRef, useState } from "react";
import { isImageUploadAvailable } from "@/lib/firebase";
import { ACCEPT_ATTR, UploadError, uploadArticleImage } from "@/lib/image-upload";

interface ImageUploadButtonProps {
  onUploaded: (url: string) => void;
  /** Show a drag-and-drop area instead of a compact button. */
  variant?: "dropzone" | "button";
  label?: string;
}

/** Upload an image from the computer to Cloud Storage (admins only). */
export function ImageUploadButton({
  onUploaded,
  variant = "dropzone",
  label = "Upload image",
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  if (!isImageUploadAvailable) {
    return (
      <p className="text-[11px] text-stone-500">
        Image upload works on the staging and live sites (Firebase Storage). In
        local preview mode, paste an image URL instead.
      </p>
    );
  }

  const busy = progress !== null;

  const handleFile = async (file: File | undefined) => {
    if (!file || busy) return;
    setError(null);
    setProgress(0);
    try {
      const url = await uploadArticleImage(file, setProgress);
      onUploaded(url);
    } catch (err) {
      setError(
        err instanceof UploadError || err instanceof Error
          ? err.message
          : "Upload failed."
      );
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT_ATTR}
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  );

  const status = busy ? `Uploading… ${progress}%` : null;

  if (variant === "button") {
    return (
      <span className="inline-flex flex-col gap-1">
        {input}
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="rounded-xs border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-stone-900 disabled:opacity-60 cursor-pointer"
        >
          {status ?? label}
        </button>
        {error && <span className="text-[11px] text-red-700">{error}</span>}
      </span>
    );
  }

  return (
    <div>
      {input}
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex w-full flex-col items-center justify-center gap-1 rounded-xs border-2 border-dashed px-3 py-4 text-center transition-colors cursor-pointer disabled:cursor-wait ${
          dragging
            ? "border-orange-500 bg-orange-50"
            : "border-stone-300 bg-stone-50 hover:border-stone-500"
        }`}
      >
        <span className="text-xs font-semibold text-stone-800">
          {status ?? `${label} — click or drop a file`}
        </span>
        <span className="text-[11px] text-stone-500">
          JPG, PNG, WebP, GIF or AVIF · auto-resized to WebP · max 5 MB after compression
        </span>
        {busy && (
          <span className="mt-1 h-1 w-full overflow-hidden rounded-full bg-stone-200">
            <span
              className="block h-full bg-orange-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </span>
        )}
      </button>
      {error && <p className="mt-1 text-[11px] text-red-700">{error}</p>}
    </div>
  );
}
