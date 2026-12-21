import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession } from "@/lib/admin-session";
import { readLocalNavigation, writeLocalNavigation } from "@/lib/local-store";
import { allSections, cleanNavigation, linkItems } from "@/lib/navigation";

/** Local preview only (getPreviewSession is off when Firebase is configured). */
export async function GET() {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ navigation: await readLocalNavigation() });
}

export async function PUT(request: NextRequest) {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const nav = cleanNavigation(await request.json());
  if (!nav) return NextResponse.json({ error: "Bad menu" }, { status: 400 });
  // Same rule as Firestore: lists may only name known sections and links.
  const known = new Set([...allSections(nav), ...linkItems(nav)].map((c) => c.slug));
  if (![...nav.main, ...nav.more, ...nav.hidden].every((slug) => known.has(slug))) {
    return NextResponse.json({ error: "The menu lists an unknown item." }, { status: 400 });
  }
  await writeLocalNavigation(nav);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
