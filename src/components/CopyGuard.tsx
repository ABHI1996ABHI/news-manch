"use client";

import { useEffect } from "react";

/**
 * Discourages copying story text and saving photos on public pages:
 * no text selection (see .copy-guard in globals.css), and copy, cut,
 * right-click, drag and "save page" are blocked. Form fields stay usable.
 *
 * This is a deterrent only: anyone determined can still read the page
 * source or take a screenshot. Screen readers and search engines read
 * the text as normal.
 */
const ALLOWED = 'input, textarea, select, [contenteditable="true"], [data-allow-copy]';

function allowed(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(ALLOWED) !== null;
}

export function CopyGuard() {
  useEffect(() => {
    const block = (event: Event) => {
      if (!allowed(event.target)) event.preventDefault();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || allowed(event.target)) return;
      const key = event.key.toLowerCase();
      // Copy, cut, select all, save page.
      if (key === "c" || key === "x" || key === "a" || key === "s") event.preventDefault();
    };
    const events = ["copy", "cut", "contextmenu", "dragstart", "selectstart"] as const;
    events.forEach((name) => document.addEventListener(name, block));
    document.addEventListener("keydown", onKey);
    return () => {
      events.forEach((name) => document.removeEventListener(name, block));
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
