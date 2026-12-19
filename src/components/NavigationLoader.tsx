"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { LOADER_IMAGES, LogoLoader } from "@/components/LogoLoader";

/** Wait before showing, so fast page changes don't flash the loader. */
const SHOW_AFTER_MS = 300;
/** Never cover the page for longer than this (e.g. a failed navigation). */
const GIVE_UP_MS = 15000;

/**
 * Shows the logo loader over the page when a click on an internal link
 * takes a moment to load the next page. Render it inside <Suspense>.
 */
export function NavigationLoader() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = search ? `${pathname}?${search}` : pathname;

  // `from` = the page the click happened on; hidden again once we've left it.
  const [pending, setPending] = useState<{ from: string; shown: boolean } | null>(null);
  const timers = useRef<number[]>([]);

  // Download the loader's two small images once the page is idle, so they
  // are ready when a slow page change needs them.
  useEffect(() => {
    const load = () => Object.values(LOADER_IMAGES).forEach((src) => (new Image().src = src));
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(load, 2000);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (or only a #section on it): nothing to load.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      clear();
      const from = window.location.pathname + window.location.search;
      setPending({ from, shown: false });
      timers.current.push(
        window.setTimeout(() => setPending((p) => (p && p.from === from ? { ...p, shown: true } : p)), SHOW_AFTER_MS),
        window.setTimeout(() => setPending(null), GIVE_UP_MS)
      );
    };

    const onPop = () => {
      clear();
      setPending(null);
    };

    // Capture phase: Next.js <Link> cancels the click before it bubbles here.
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      clear();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  const visible = pending?.shown === true && pending.from === here;
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#faf9f6]/75 backdrop-blur-[2px] animate-[logo-loader-fade_150ms_ease-out]">
      <LogoLoader size="lg" label="Loading…" />
    </div>
  );
}
