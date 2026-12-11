"use client";

import { ClipboardEvent, useEffect, useRef, useState } from "react";
import {
  estimateReadingTimeMinutes,
  htmlToPlainText,
  sanitizeArticleHtml,
} from "@/lib/sanitize-html";

interface RichTextEditorProps {
  initialHtml: string;
  editorKey: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({
  initialHtml,
  editorKey,
  onChange,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const savedRangeRef = useRef<Range | null>(null);
  const [plainPreview, setPlainPreview] = useState(() =>
    htmlToPlainText(initialHtml)
  );

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML =
        initialHtml || "<p>Start writing your dispatch here...</p>";
      setPlainPreview(htmlToPlainText(initialHtml));
    }
    // Re-initialize DOM only when switching to a different article record
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorKey]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    setPlainPreview(htmlToPlainText(html));
    onChange(html);
  };

  const runCommand = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    emitChange();
  };

  const openLinkPrompt = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
    setLinkUrl("https://");
    setLinkModalOpen(true);
  };

  const applyLink = () => {
    setLinkModalOpen(false);
    const trimmed = linkUrl.trim();
    if (!trimmed) return;

    editorRef.current?.focus();
    const selection = window.getSelection();
    if (selection && savedRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    document.execCommand("createLink", false, trimmed);
    emitChange();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const pastedHtml = event.clipboardData.getData("text/html");
    const pastedText = event.clipboardData.getData("text/plain");

    if (pastedHtml) {
      // Strip inline style attributes from external word processors while preserving semantic formatting
      const cleaned = sanitizeArticleHtml(pastedHtml).replace(
        /\s+style\s*=\s*("[^"]*"|'[^']*')/gi,
        ""
      );
      document.execCommand("insertHTML", false, cleaned);
    } else if (pastedText) {
      const paragraphs = pastedText
        .split(/\n{2,}/)
        .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
        .join("");
      document.execCommand("insertHTML", false, paragraphs);
    }
    emitChange();
  };

  const wordCount = plainPreview
    ? plainPreview.split(/\s+/).filter(Boolean).length
    : 0;
  const readingMinutes = estimateReadingTimeMinutes(plainPreview);

  return (
    <div className="rounded-xs border border-stone-300 bg-white overflow-hidden">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-200 bg-stone-50 px-3 py-2">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("formatBlock", "p")}
          title="Normal Paragraph"
          className="rounded px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          Body
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("formatBlock", "h2")}
          title="Section Heading (H2)"
          className="rounded px-2 py-1 text-xs font-bold text-stone-800 hover:bg-stone-200 cursor-pointer"
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("formatBlock", "h3")}
          title="Subheading (H3)"
          className="rounded px-2 py-1 text-xs font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          H3
        </button>

        <span className="mx-1 h-4 w-px bg-stone-300" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("bold")}
          title="Bold (Cmd/Ctrl+B)"
          className="rounded px-2.5 py-1 text-xs font-bold text-stone-900 hover:bg-stone-200 cursor-pointer"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("italic")}
          title="Italic (Cmd/Ctrl+I)"
          className="rounded px-2.5 py-1 text-xs italic font-serif text-stone-900 hover:bg-stone-200 cursor-pointer"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("underline")}
          title="Underline (Cmd/Ctrl+U)"
          className="rounded px-2.5 py-1 text-xs underline text-stone-900 hover:bg-stone-200 cursor-pointer"
        >
          U
        </button>

        <span className="mx-1 h-4 w-px bg-stone-300" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("formatBlock", "blockquote")}
          title="Editorial Pull Quote"
          className="rounded px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          “Quote”
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("insertUnorderedList")}
          title="Bulleted List"
          className="rounded px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          • List
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("insertOrderedList")}
          title="Numbered List"
          className="rounded px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          1. List
        </button>

        <span className="mx-1 h-4 w-px bg-stone-300" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLinkPrompt}
          title="Insert Hyperlink"
          className="rounded px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
        >
          Link
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand("unlink")}
          title="Remove Hyperlink"
          className="rounded px-2 py-1 text-xs text-stone-500 hover:bg-stone-200 cursor-pointer"
        >
          Unlink
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            runCommand("removeFormat");
            runCommand("formatBlock", "p");
          }}
          title="Clear Formatting"
          className="ml-auto rounded px-2 py-1 text-xs text-stone-500 hover:bg-stone-200 cursor-pointer"
        >
          Clear Format
        </button>
      </div>

      {/* Inline URL Popover */}
      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-amber-50 px-3 py-2 text-xs">
          <span className="font-semibold text-stone-700">Link URL:</span>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 min-w-48 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-900 focus:border-stone-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded bg-stone-900 px-3 py-1 font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="rounded px-2 py-1 text-stone-600 hover:bg-stone-200 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Editable Rich Text Surface */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onPaste={handlePaste}
        role="textbox"
        aria-multiline="true"
        aria-label="Article body editor"
        className="editorial-prose wysiwyg-canvas min-h-96 p-5 focus:outline-none"
      />

      {/* Footer Metrics */}
      <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-4 py-2 text-xs text-stone-500">
        <span>Rich Text WYSIWYG · Semantic HTML</span>
        <span className="font-mono">
          {wordCount} words · ~{readingMinutes} min read
        </span>
      </div>
    </div>
  );
}
