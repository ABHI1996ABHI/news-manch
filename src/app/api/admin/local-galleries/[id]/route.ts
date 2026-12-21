import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession } from "@/lib/admin-session";
import { readLocalGalleries, writeLocalGalleries } from "@/lib/local-store";
import { buildGalleryRecord, galleryInputError } from "@/lib/galleries";
import { GalleryInput } from "@/types/news";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function refresh() {
  revalidateTag("news", "max");
  revalidatePath("/", "layout");
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const input = (await request.json()) as GalleryInput;
  const problem = galleryInputError(input);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const galleries = await readLocalGalleries();
  const existing = galleries.find((g) => g.id === id);
  if (!existing) return NextResponse.json({ error: "Gallery not found" }, { status: 404 });
  if (galleries.some((g) => g.slug === input.slug && g.id !== id)) {
    return NextResponse.json({ error: `Another gallery already uses "${input.slug}".` }, { status: 409 });
  }
  const updated = buildGalleryRecord(input, existing);
  await writeLocalGalleries(galleries.map((g) => (g.id === id ? updated : g)));
  refresh();
  return NextResponse.json({ gallery: updated });
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  if (!(await getPreviewSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const galleries = await readLocalGalleries();
  await writeLocalGalleries(galleries.filter((g) => g.id !== id));
  refresh();
  return NextResponse.json({ ok: true });
}
