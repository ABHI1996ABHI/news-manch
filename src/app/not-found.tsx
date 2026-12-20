import type { Metadata } from "next";
import { SiteChrome } from "@/components/SiteChrome";
import { NotFoundMessage } from "@/components/NotFoundMessage";

export const metadata: Metadata = { title: "Page Not Found" };

/**
 * Any address with no page (a real 404 status), including missing stories,
 * authors and sections that src/proxy.ts sends here. Keeps the site's
 * header, menu and footer.
 */
export default function NotFound() {
  return (
    <SiteChrome>
      <NotFoundMessage />
    </SiteChrome>
  );
}
