"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { StarterKit } from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { TextAlign } from "@tiptap/extension-text-align";
import { Highlight } from "@tiptap/extension-highlight";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Youtube } from "@tiptap/extension-youtube";
import { TableKit } from "@tiptap/extension-table";
import { ImageUploadButton } from "@/components/admin/ImageUploadButton";
import { Figure } from "@/components/admin/editor/Figure";
import { SocialEmbed } from "@/components/admin/editor/SocialEmbed";
import {
  estimateReadingTimeMinutes,
  sanitizeArticleHtml,
} from "@/lib/sanitize-html";
import { LogoLoader } from "@/components/LogoLoader";

interface RichTextEditorProps {
  initialHtml: string;
  editorKey: string;
  onChange: (html: string) => void;
}

type Panel = "link" | "image" | "video" | "social" | "color" | "shortcuts" | null;

/** Firestore rules cap contentHtml at 200,000 characters. */
const MAX_HTML_LENGTH = 200_000;

const TEXT_COLORS = [
  { name: "Ink", value: "#1c1917" },
  { name: "Manch orange", value: "#b8431a" },
  { name: "News red", value: "#b91c1c" },
  { name: "Slate", value: "#57534e" },
  { name: "Blue", value: "#1d4ed8" },
  { name: "Green", value: "#15803d" },
  { name: "Amber", value: "#b45309" },
];

const HIGHLIGHT_COLORS = [
  { name: "Yellow", value: "#fef08a" },
  { name: "Green", value: "#bbf7d0" },
  { name: "Blue", value: "#bfdbfe" },
  { name: "Pink", value: "#fbcfe8" },
];

const SHORTCUTS: [string, string][] = [
  ["Bold / Italic / Underline", "⌘B / ⌘I / ⌘U"],
  ["Strikethrough", "⌘⇧S"],
  ["Inline code", "⌘E"],
  ["Link", "⌘K"],
  ["Heading 2 / 3 / 4", "⌘⌥2 / ⌘⌥3 / ⌘⌥4"],
  ["Body paragraph", "⌘⌥0"],
  ["Bullet / numbered list", "⌘⇧8 / ⌘⇧7"],
  ["Quote", "⌘⇧B"],
  ["Align left / center / right", "⌘⇧L / ⌘⇧E / ⌘⇧R"],
  ["Undo / Redo", "⌘Z / ⌘⇧Z"],
  ["Markdown while typing", "## heading · > quote · - list · 1. list · --- rule"],
  ["Exit full screen", "Esc"],
];

function draftStorageKey(editorKey: string) {
  return `chronicle:editor-draft:${editorKey}`;
}

/** Adds https:// to bare domains; keeps relative, anchor, mailto and tel links. */
function normalizeUrl(raw: string): string {
  const url = raw.trim();
  if (!url) return "";
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return url;
  return `https://${url}`;
}

function isSafeImageUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith("/");
}

export function RichTextEditor({
  initialHtml,
  editorKey,
  onChange,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const baselineRef = useRef<string>("");
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openLinkPanelRef = useRef<() => void>(() => {});

  const [panel, setPanel] = useState<Panel>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [sourceMode, setSourceMode] = useState(false);
  const [sourceHtml, setSourceHtml] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [recovery, setRecovery] = useState<{ html: string; savedAt: number } | null>(null);

  const scheduleAutosave = useCallback(
    (html: string) => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(() => {
        try {
          const key = draftStorageKey(editorKey);
          if (html === baselineRef.current) {
            localStorage.removeItem(key);
            setSavedAt(null);
          } else {
            const now = Date.now();
            localStorage.setItem(key, JSON.stringify({ html, savedAt: now }));
            setSavedAt(now);
          }
        } catch {
          // Storage full or disabled: autosave is best-effort.
        }
      }, 800);
    },
    [editorKey]
  );

  const editor = useEditor(
    {
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      extensions: [
        StarterKit.configure({
          heading: { levels: [2, 3, 4] },
          link: {
            openOnClick: false,
            autolink: true,
            defaultProtocol: "https",
            HTMLAttributes: { target: null, rel: null },
          },
        }),
        Placeholder.configure({
          placeholder:
            "Start writing your dispatch… Type ## for a heading, > for a quote, - for a list.",
        }),
        TextAlign.configure({ types: ["heading", "paragraph"] }),
        Highlight.configure({ multicolor: true }),
        Subscript,
        Superscript,
        TextStyle,
        Color,
        Youtube.configure({ nocookie: true, width: 640, height: 360 }),
        TableKit.configure({ table: { resizable: false } }),
        Figure,
        SocialEmbed,
      ],
      content: initialHtml || "",
      editorProps: {
        attributes: {
          class:
            "editorial-prose wysiwyg-canvas tiptap-canvas min-h-[28rem] px-6 py-5 focus:outline-none",
          "aria-label": "Article body editor",
        },
        handleKeyDown: (_view, event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            openLinkPanelRef.current();
            return true;
          }
          return false;
        },
      },
      onCreate: ({ editor: created }) => {
        baselineRef.current = created.getHTML();
        try {
          const raw = localStorage.getItem(draftStorageKey(editorKey));
          if (raw) {
            const draft = JSON.parse(raw) as { html?: string; savedAt?: number };
            if (draft.html && draft.html !== baselineRef.current) {
              setRecovery({ html: draft.html, savedAt: draft.savedAt ?? Date.now() });
            }
          }
        } catch {
          // Ignore unreadable drafts.
        }
      },
      onUpdate: ({ editor: updated }) => {
        const html = updated.getHTML();
        onChangeRef.current(html);
        scheduleAutosave(html);
      },
    },
    [editorKey]
  );

  useEffect(
    () => () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [fullscreen]);

  useEffect(() => {
    openLinkPanelRef.current = () => setPanel("link");
  }, []);

  // Must be referentially stable: BubbleMenu dispatches an options-update
  // transaction whenever shouldShow changes, which would re-render this
  // component and loop forever if a new function were passed each render.
  const bubbleShouldShow = useCallback(
    ({ editor: e, state }: { editor: Editor; state: Editor["state"] }) =>
      !state.selection.empty && !e.isActive("figure") && !e.isActive("youtube"),
    []
  );

  const toggleSourceMode = () => {
    if (!editor) return;
    if (sourceMode) {
      editor.commands.setContent(sanitizeArticleHtml(sourceHtml), { emitUpdate: true });
      setSourceMode(false);
    } else {
      setSourceHtml(editor.getHTML());
      setPanel(null);
      setSourceMode(true);
    }
  };

  const restoreDraft = () => {
    if (!editor || !recovery) return;
    editor.commands.setContent(recovery.html, { emitUpdate: true });
    setRecovery(null);
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey(editorKey));
    } catch {
      // ignore
    }
    setRecovery(null);
  };

  if (!editor) {
    return (
      <div className="flex min-h-[32rem] items-center justify-center rounded-xs border border-stone-300 bg-white p-6">
        <LogoLoader size="sm" label="Loading the editor…" />
      </div>
    );
  }

  const text = editor.getText();
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const characterCount = text.length;
  const readingMinutes = estimateReadingTimeMinutes(text);
  const htmlLength = editor.getHTML().length;
  const inTable = editor.isActive("table");

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-white"
          : "rounded-xs border border-stone-300 bg-white"
      }
    >
      {/* Main toolbar */}
      <div
        role="toolbar"
        aria-label="Formatting"
        className={`sticky z-[5] flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-stone-50 px-2 py-1.5 ${
          // Below the page's sticky bars; at the very top in full-screen focus mode.
          fullscreen ? "top-0" : "top-[var(--editor-sticky-top,0px)]"
        }`}
      >
        <ToolbarButton title="Undo (⌘Z)" onClick={() => editor.chain().focus().undo().run()} disabled={sourceMode || !editor.can().undo()}>
          ↶
        </ToolbarButton>
        <ToolbarButton title="Redo (⌘⇧Z)" onClick={() => editor.chain().focus().redo().run()} disabled={sourceMode || !editor.can().redo()}>
          ↷
        </ToolbarButton>

        <Divider />

        <select
          aria-label="Text style"
          disabled={sourceMode}
          value={currentBlock(editor)}
          onChange={(e) => setBlock(editor, e.target.value)}
          className="h-7 rounded border border-stone-300 bg-white px-1.5 text-xs text-stone-800 focus:border-stone-900 focus:outline-none disabled:opacity-50"
        >
          <option value="paragraph">Body text</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="blockquote">Pull quote</option>
          <option value="codeBlock">Code block</option>
        </select>

        <Divider />

        <ToolbarButton title="Bold (⌘B)" active={editor.isActive("bold")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBold().run()}>
          <span className="font-bold">B</span>
        </ToolbarButton>
        <ToolbarButton title="Italic (⌘I)" active={editor.isActive("italic")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <span className="font-serif italic">I</span>
        </ToolbarButton>
        <ToolbarButton title="Underline (⌘U)" active={editor.isActive("underline")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <span className="underline">U</span>
        </ToolbarButton>
        <ToolbarButton title="Strikethrough (⌘⇧S)" active={editor.isActive("strike")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <span className="line-through">S</span>
        </ToolbarButton>
        <ToolbarButton title="Inline code (⌘E)" active={editor.isActive("code")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleCode().run()}>
          <span className="font-mono">{"</>"}</span>
        </ToolbarButton>
        <ToolbarButton title="Subscript" active={editor.isActive("subscript")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleSubscript().run()}>
          x<sub>2</sub>
        </ToolbarButton>
        <ToolbarButton title="Superscript" active={editor.isActive("superscript")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleSuperscript().run()}>
          x<sup>2</sup>
        </ToolbarButton>
        <ToolbarButton title="Text colour & highlight" active={panel === "color"} disabled={sourceMode} onClick={() => setPanel(panel === "color" ? null : "color")}>
          <span className="font-bold text-red-700">A</span>
          <span className="ml-0.5 rounded-sm bg-yellow-200 px-0.5">▾</span>
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Align left (⌘⇧L)" active={editor.isActive({ textAlign: "left" })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign("left").run()}>
          <AlignIcon kind="left" />
        </ToolbarButton>
        <ToolbarButton title="Align center (⌘⇧E)" active={editor.isActive({ textAlign: "center" })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign("center").run()}>
          <AlignIcon kind="center" />
        </ToolbarButton>
        <ToolbarButton title="Align right (⌘⇧R)" active={editor.isActive({ textAlign: "right" })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          <AlignIcon kind="right" />
        </ToolbarButton>
        <ToolbarButton title="Justify (⌘⇧J)" active={editor.isActive({ textAlign: "justify" })} disabled={sourceMode} onClick={() => editor.chain().focus().setTextAlign("justify").run()}>
          <AlignIcon kind="justify" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Bulleted list (⌘⇧8)" active={editor.isActive("bulletList")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </ToolbarButton>
        <ToolbarButton title="Numbered list (⌘⇧7)" active={editor.isActive("orderedList")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          1. List
        </ToolbarButton>
        <ToolbarButton title="Pull quote (⌘⇧B)" active={editor.isActive("blockquote")} disabled={sourceMode} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          “ ”
        </ToolbarButton>
        <ToolbarButton title="Divider line" disabled={sourceMode} onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          ―
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Link (⌘K)" active={editor.isActive("link") || panel === "link"} disabled={sourceMode} onClick={() => setPanel(panel === "link" ? null : "link")}>
          Link
        </ToolbarButton>
        <ToolbarButton title="Image with caption" active={editor.isActive("figure") || panel === "image"} disabled={sourceMode} onClick={() => setPanel(panel === "image" ? null : "image")}>
          Image
        </ToolbarButton>
        <ToolbarButton title="YouTube video" active={panel === "video"} disabled={sourceMode} onClick={() => setPanel(panel === "video" ? null : "video")}>
          Video
        </ToolbarButton>
        <ToolbarButton title="Instagram or X (Twitter) post — or just paste the link" active={editor.isActive("socialEmbed") || panel === "social"} disabled={sourceMode} onClick={() => setPanel(panel === "social" ? null : "social")}>
          Post
        </ToolbarButton>
        <ToolbarButton
          title="Insert table"
          active={inTable}
          disabled={sourceMode || inTable}
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          Table
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Clear formatting" disabled={sourceMode} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          Clear
        </ToolbarButton>

        <div className="ml-auto flex items-center gap-0.5">
          <ToolbarButton title="Keyboard shortcuts" active={panel === "shortcuts"} onClick={() => setPanel(panel === "shortcuts" ? null : "shortcuts")}>
            ⌘?
          </ToolbarButton>
          <ToolbarButton title="Edit HTML source" active={sourceMode} onClick={toggleSourceMode}>
            {"<HTML>"}
          </ToolbarButton>
          <ToolbarButton title={fullscreen ? "Exit full screen (Esc)" : "Full screen writing mode"} active={fullscreen} onClick={() => setFullscreen((v) => !v)}>
            {fullscreen ? "⤡ Exit" : "⤢ Focus"}
          </ToolbarButton>
        </div>
      </div>

      {/* Contextual table toolbar */}
      {inTable && !sourceMode && (
        <div className="flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-sky-50 px-2 py-1 text-xs">
          <span className="mr-1 font-semibold text-sky-900">Table:</span>
          <ToolbarButton title="Add row above" onClick={() => editor.chain().focus().addRowBefore().run()}>+ Row ↑</ToolbarButton>
          <ToolbarButton title="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>+ Row ↓</ToolbarButton>
          <ToolbarButton title="Add column left" onClick={() => editor.chain().focus().addColumnBefore().run()}>+ Col ←</ToolbarButton>
          <ToolbarButton title="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Col →</ToolbarButton>
          <Divider />
          <ToolbarButton title="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}>− Row</ToolbarButton>
          <ToolbarButton title="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()}>− Col</ToolbarButton>
          <Divider />
          <ToolbarButton title="Toggle header row" onClick={() => editor.chain().focus().toggleHeaderRow().run()}>Header row</ToolbarButton>
          <ToolbarButton title="Merge or split cells" disabled={!editor.can().mergeOrSplit()} onClick={() => editor.chain().focus().mergeOrSplit().run()}>Merge/Split</ToolbarButton>
          <ToolbarButton title="Delete table" onClick={() => editor.chain().focus().deleteTable().run()}>
            <span className="text-red-700">Delete table</span>
          </ToolbarButton>
        </div>
      )}

      {/* Tool panels */}
      {panel === "link" && <LinkPanel editor={editor} onClose={() => setPanel(null)} />}
      {panel === "image" && <ImagePanel editor={editor} onClose={() => setPanel(null)} />}
      {panel === "video" && <VideoPanel editor={editor} onClose={() => setPanel(null)} />}
      {panel === "social" && <SocialPanel editor={editor} onClose={() => setPanel(null)} />}
      {panel === "color" && <ColorPanel editor={editor} onClose={() => setPanel(null)} />}
      {panel === "shortcuts" && (
        <div className="border-b border-stone-200 bg-stone-50 px-4 py-3 text-xs">
          <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {SHORTCUTS.map(([label, keys]) => (
              <div key={label} className="flex justify-between gap-4">
                <span className="text-stone-600">{label}</span>
                <kbd className="font-mono text-stone-900">{keys}</kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unsaved draft recovery */}
      {recovery && (
        <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <span>
            Unsaved changes from {new Date(recovery.savedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST were found on this device.
          </span>
          <button type="button" onClick={restoreDraft} className="rounded bg-amber-900 px-2.5 py-1 font-semibold text-white hover:bg-amber-800 cursor-pointer">
            Restore
          </button>
          <button type="button" onClick={discardDraft} className="rounded px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer">
            Discard
          </button>
        </div>
      )}

      {/* Writing surface */}
      <div className={fullscreen ? "flex-1 overflow-y-auto bg-stone-50" : ""}>
        <div className={fullscreen ? "mx-auto my-8 max-w-3xl rounded-xs border border-stone-200 bg-white shadow-sm" : ""}>
          {sourceMode ? (
            <textarea
              aria-label="Article HTML source"
              value={sourceHtml}
              onChange={(e) => setSourceHtml(e.target.value)}
              spellCheck={false}
              className="block min-h-[28rem] w-full resize-y bg-stone-950 p-5 font-mono text-xs leading-relaxed text-emerald-200 focus:outline-none"
            />
          ) : (
            <EditorContent editor={editor} />
          )}
        </div>
      </div>

      {/* Selection bubble menu */}
      {!sourceMode && (
        <BubbleMenu
          editor={editor}
          shouldShow={bubbleShouldShow}
          className="flex items-center gap-0.5 rounded border border-stone-700 bg-stone-900 px-1 py-0.5 shadow-lg"
        >
          <BubbleButton active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
            <span className="font-bold">B</span>
          </BubbleButton>
          <BubbleButton active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <span className="font-serif italic">I</span>
          </BubbleButton>
          <BubbleButton active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <span className="underline">U</span>
          </BubbleButton>
          <BubbleButton active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight({ color: HIGHLIGHT_COLORS[0].value }).run()}>
            <span className="rounded-sm bg-yellow-200 px-0.5 text-stone-900">H</span>
          </BubbleButton>
          <BubbleButton active={editor.isActive("link")} onClick={() => setPanel("link")}>
            Link
          </BubbleButton>
        </BubbleMenu>
      )}

      {/* Footer metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-2 text-xs text-stone-500">
        <span>
          {sourceMode
            ? "Editing HTML — switch back to apply (unsafe tags are removed)"
            : savedAt
              ? `Draft autosaved on this device · ${new Date(savedAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", timeStyle: "short" })} IST`
              : "Rich text · Semantic HTML · Autosaves on this device"}
        </span>
        <span className="font-mono">
          {wordCount.toLocaleString()} words · {characterCount.toLocaleString()} chars · ~{readingMinutes} min read
          {htmlLength > MAX_HTML_LENGTH * 0.9 && (
            <span className={htmlLength > MAX_HTML_LENGTH ? "ml-2 font-bold text-red-700" : "ml-2 text-amber-700"}>
              {htmlLength > MAX_HTML_LENGTH ? "Too long to save" : "Near size limit"} ({Math.round((htmlLength / MAX_HTML_LENGTH) * 100)}%)
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function currentBlock(editor: Editor): string {
  if (editor.isActive("heading", { level: 2 })) return "h2";
  if (editor.isActive("heading", { level: 3 })) return "h3";
  if (editor.isActive("heading", { level: 4 })) return "h4";
  if (editor.isActive("codeBlock")) return "codeBlock";
  if (editor.isActive("blockquote")) return "blockquote";
  return "paragraph";
}

function setBlock(editor: Editor, value: string) {
  const chain = editor.chain().focus();
  if (editor.isActive("blockquote") && value !== "blockquote") chain.lift("blockquote");
  switch (value) {
    case "h2":
      chain.setHeading({ level: 2 }).run();
      break;
    case "h3":
      chain.setHeading({ level: 3 }).run();
      break;
    case "h4":
      chain.setHeading({ level: 4 }).run();
      break;
    case "blockquote":
      chain.setParagraph().setBlockquote().run();
      break;
    case "codeBlock":
      chain.setCodeBlock().run();
      break;
    default:
      chain.setParagraph().run();
  }
}

function ToolbarButton({
  title,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
        active ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-200"
      }`}
    >
      {children}
    </button>
  );
}

function BubbleButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`rounded px-2 py-1 text-xs font-semibold cursor-pointer ${
        active ? "bg-white text-stone-900" : "text-stone-100 hover:bg-stone-700"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-4 w-px bg-stone-300" />;
}

function AlignIcon({ kind }: { kind: "left" | "center" | "right" | "justify" }) {
  const lines: [number, number][] =
    kind === "left"
      ? [[2, 14], [2, 10], [2, 14], [2, 8]]
      : kind === "center"
        ? [[2, 14], [4, 12], [2, 14], [5, 11]]
        : kind === "right"
          ? [[2, 14], [6, 14], [2, 14], [8, 14]]
          : [[2, 14], [2, 14], [2, 14], [2, 14]];
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="1.6">
      {lines.map(([x1, x2], i) => (
        <line key={i} x1={x1} x2={x2} y1={3 + i * 3.4} y2={3 + i * 3.4} />
      ))}
    </svg>
  );
}

function PanelShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-amber-50 px-3 py-2 text-xs">
      {children}
    </div>
  );
}

const panelInput =
  "min-w-40 flex-1 rounded border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-900 focus:border-stone-900 focus:outline-none";
const panelPrimary =
  "rounded bg-stone-900 px-3 py-1 font-semibold text-white hover:bg-stone-800 cursor-pointer";
const panelSecondary =
  "rounded px-2 py-1 text-stone-600 hover:bg-stone-200 cursor-pointer";

function LinkPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const existing = editor.getAttributes("link") as { href?: string; target?: string | null };
  const [url, setUrl] = useState(existing.href ?? "");
  const [newTab, setNewTab] = useState(existing.target === "_blank");

  const apply = () => {
    const href = normalizeUrl(url);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) {
      chain.unsetLink().run();
    } else if (editor.state.selection.empty && !editor.isActive("link")) {
      chain
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href, target: newTab ? "_blank" : null } }],
        })
        .run();
    } else {
      chain.setLink({ href, target: newTab ? "_blank" : null }).run();
    }
    onClose();
  };

  return (
    <PanelShell>
      <span className="font-semibold text-stone-700">Link:</span>
      <input
        autoFocus
        type="text"
        inputMode="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
          if (e.key === "Escape") onClose();
        }}
        placeholder="https://example.com or /article/slug"
        className={panelInput}
      />
      <label className="flex items-center gap-1 text-stone-700">
        <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} />
        Open in new tab
      </label>
      <button type="button" onClick={apply} className={panelPrimary}>
        Apply
      </button>
      {editor.isActive("link") && (
        <button
          type="button"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            onClose();
          }}
          className={panelSecondary}
        >
          Remove link
        </button>
      )}
      <button type="button" onClick={onClose} className={panelSecondary}>
        Cancel
      </button>
    </PanelShell>
  );
}

function ImagePanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const editing = editor.isActive("figure");
  const current = editing
    ? (editor.getAttributes("figure") as { src?: string; alt?: string; caption?: string })
    : {};
  const [src, setSrc] = useState(current.src ?? "");
  const [alt, setAlt] = useState(current.alt ?? "");
  const [caption, setCaption] = useState(current.caption ?? "");
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const url = src.trim();
    if (!isSafeImageUrl(url)) {
      setError("Use an https:// image address or a site path like /images/photo.jpg");
      return;
    }
    const attrs = { src: url, alt: alt.trim(), caption: caption.trim() };
    if (editing) editor.chain().focus().updateFigure(attrs).run();
    else editor.chain().focus().setFigure(attrs).run();
    onClose();
  };

  return (
    <PanelShell>
      <span className="font-semibold text-stone-700">{editing ? "Edit image:" : "Image:"}</span>
      <input autoFocus value={src} onChange={(e) => setSrc(e.target.value)} placeholder="Image URL (https://… or /images/…)" className={panelInput} />
      <ImageUploadButton variant="button" label="Upload…" onUploaded={(url) => setSrc(url)} />
      <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Alt text (describe the image for screen readers)" className={panelInput} />
      <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption & credit (optional)" className={panelInput} />
      <button type="button" onClick={apply} className={panelPrimary}>
        {editing ? "Update" : "Insert"}
      </button>
      <button type="button" onClick={onClose} className={panelSecondary}>
        Cancel
      </button>
      {error && <span className="w-full text-red-700">{error}</span>}
    </PanelShell>
  );
}

function VideoPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const ok = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    if (!ok) {
      setError("That isn't a YouTube link. Paste a youtube.com/watch?v=… or youtu.be/… address.");
      return;
    }
    onClose();
  };

  return (
    <PanelShell>
      <span className="font-semibold text-stone-700">YouTube:</span>
      <input
        autoFocus
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
        }}
        placeholder="https://www.youtube.com/watch?v=…"
        className={panelInput}
      />
      <button type="button" onClick={apply} className={panelPrimary}>
        Embed
      </button>
      <button type="button" onClick={onClose} className={panelSecondary}>
        Cancel
      </button>
      {error && <span className="w-full text-red-700">{error}</span>}
    </PanelShell>
  );
}

function SocialPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const ok = editor.chain().focus().setSocialEmbed(url.trim()).run();
    if (!ok) {
      setError(
        "That isn't an Instagram post/reel or X (Twitter) post link. Paste e.g. instagram.com/reel/… or x.com/user/status/…"
      );
      return;
    }
    onClose();
  };

  return (
    <PanelShell>
      <span className="font-semibold text-stone-700">Instagram / X post:</span>
      <input
        autoFocus
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
        }}
        placeholder="https://www.instagram.com/reel/… or https://x.com/…/status/…"
        className={panelInput}
      />
      <button type="button" onClick={apply} className={panelPrimary}>
        Embed
      </button>
      <button type="button" onClick={onClose} className={panelSecondary}>
        Cancel
      </button>
      <span className="w-full text-stone-500">
        Tip: you can also paste the link on its own line in the story and it embeds automatically.
      </span>
      {error && <span className="w-full text-red-700">{error}</span>}
    </PanelShell>
  );
}

function ColorPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  return (
    <PanelShell>
      <span className="font-semibold text-stone-700">Text colour:</span>
      {TEXT_COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          title={c.name}
          aria-label={`Text colour ${c.name}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().setColor(c.value).run()}
          className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
            editor.isActive("textStyle", { color: c.value }) ? "border-stone-900" : "border-white"
          }`}
          style={{ backgroundColor: c.value }}
        />
      ))}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().unsetColor().run()} className={panelSecondary}>
        Default
      </button>
      <span className="ml-3 font-semibold text-stone-700">Highlight:</span>
      {HIGHLIGHT_COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          title={c.name}
          aria-label={`Highlight ${c.name}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHighlight({ color: c.value }).run()}
          className={`h-5 w-5 rounded border-2 cursor-pointer ${
            editor.isActive("highlight", { color: c.value }) ? "border-stone-900" : "border-stone-300"
          }`}
          style={{ backgroundColor: c.value }}
        />
      ))}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().unsetHighlight().run()} className={panelSecondary}>
        None
      </button>
      <button type="button" onClick={onClose} className={`ml-auto ${panelSecondary}`}>
        Done
      </button>
    </PanelShell>
  );
}
