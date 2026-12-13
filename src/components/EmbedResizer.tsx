"use client";

import { useEffect } from "react";
import { EMBED_MESSAGE_ORIGINS } from "@/lib/social-embed";

/**
 * Instagram and X iframes tell their parent how tall they are via
 * postMessage. We accept those messages only from the exact embed origins,
 * only for iframes on this page, and only as a bounded number.
 */
export function EmbedResizer() {
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!EMBED_MESSAGE_ORIGINS.includes(event.origin)) return;

      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;

      let height: unknown;
      const ig = data as { type?: unknown; details?: { height?: unknown } };
      if (ig.type === "MEASURE") height = ig.details?.height;
      const tw = (data as Record<string, { method?: unknown; params?: { height?: unknown }[] }>)["twttr.embed"];
      if (tw?.method === "twttr.private.resize") height = tw.params?.[0]?.height;

      if (typeof height !== "number" || !Number.isFinite(height)) return;
      const px = Math.min(Math.max(Math.round(height), 80), 4000);

      for (const frame of document.querySelectorAll<HTMLIFrameElement>(".social-embed iframe")) {
        if (frame.contentWindow === event.source) {
          frame.style.height = `${px}px`;
          break;
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return null;
}
