import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession } from "@/lib/admin-session";
import {
  buildArticleRecord,
  readLocalArticles,
  writeLocalArticles,
} from "@/lib/local-store";
import { ArticleInput } from "@/types/news";

export async function GET() {
  const session = await getPreviewSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const articles = await readLocalArticles();
  return NextResponse.json({ articles });
}

export async function POST(request: NextRequest) {
  const session = await getPreviewSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const input = (await request.json()) as ArticleInput;
  if (!input.title?.trim() || !input.slug?.trim()) {
    return NextResponse.json(
      { error: "Title and slug are required." },
      { status: 400 }
    );
  }

  const articles = await readLocalArticles();
  if (articles.some((a) => a.slug === input.slug)) {
    return NextResponse.json(
      { error: `An article with slug "${input.slug}" already exists.` },
      { status: 409 }
    );
  }

  const created = buildArticleRecord(input);
  const updatedList = created.isFeaturedHero
    ? [
        created,
        ...articles.map((item) => ({ ...item, isFeaturedHero: false })),
      ]
    : [created, ...articles];

  await writeLocalArticles(updatedList);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");

  return NextResponse.json({ article: created }, { status: 201 });
}
