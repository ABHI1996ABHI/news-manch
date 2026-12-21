"use client";

import { useEffect, useState } from "react";
import { CATEGORIES } from "@/data/mock-news";
import { fetchNavigationSettings } from "@/lib/firestore-cms";
import { allSections, applyNavigation } from "@/lib/navigation";
import type { Category } from "@/types/news";

/**
 * Every section (built-in plus the custom ones from the Navigation page),
 * in menu order. Starts with the built-in list so forms work straight away.
 */
export function useSections(): Category[] {
  const [sections, setSections] = useState<Category[]>(CATEGORIES);
  useEffect(() => {
    let cancelled = false;
    fetchNavigationSettings()
      .then((nav) => !cancelled && setSections(applyNavigation(allSections(nav), nav)))
      .catch(() => {
        // Keep the built-in list (e.g. offline); saving still works.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return sections;
}

/** Section display name from a loaded list (falls back to the address). */
export function sectionLabel(sections: Category[], slug: string): string {
  return sections.find((c) => c.slug === slug)?.name ?? slug;
}
