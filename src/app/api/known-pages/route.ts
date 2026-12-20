import { NextResponse } from "next/server";
import { getKnownPageSlugs } from "@/lib/news-service";

/** Addresses that have a page (used by src/proxy.ts to send real 404s). */
export async function GET() {
  return NextResponse.json(await getKnownPageSlugs(), {
    headers: { "Cache-Control": "no-store" },
  });
}
