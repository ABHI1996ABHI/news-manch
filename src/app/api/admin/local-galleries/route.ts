import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession } from "@/lib/admin-session";
import { readLocalGalleries, writeLocalGalleries } from "@/lib/local-store";
import { buildGalleryRecord, galleryInputError } from "@/lib/galleries";
import { GalleryInput } from "@/types/news";

/** Local preview only (getPreviewSession is off when Firebase is configured). */
export async function GET() {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ galleries: await readLocalGalleries() });
}

export async function POST(request: NextRequest) {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const input = (await request.json()) as GalleryInput;
  const problem = galleryInputError(input);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const galleries = await readLocalGalleries();
  if (galleries.some((g) => g.slug === input.slug)) {
    return NextResponse.json({ error: `A gallery with the address "${input.slug}" already exists.` }, { status: 409 });
  }
  const created = buildGalleryRecord(input);
  await writeLocalGalleries([created, ...galleries]);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");
  return NextResponse.json({ gallery: created }, { status: 201 });
}
