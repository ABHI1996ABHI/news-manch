import { featuredToClear } from "@/lib/article-schedule";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession } from "@/lib/admin-session";
import {
  buildArticleRecord,
  readLocalArticles,
  writeLocalArticles,
} from "@/lib/local-store";
import { Article, ArticleInput } from "@/types/news";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const session = await getPreviewSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const input = (await request.json()) as ArticleInput;
  const articles = await readLocalArticles();
  const existing = articles.find((item) => item.id === id);

  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  if (articles.some((item) => item.slug === input.slug && item.id !== id)) {
    return NextResponse.json(
      { error: `Another article already uses slug "${input.slug}".` },
      { status: 409 }
    );
  }

  const updated = buildArticleRecord(input, existing);
  const clear = new Set(updated.isFeaturedHero ? featuredToClear(articles, id) : []);
  const nextArticles = articles.map((item) => {
    if (item.id === id) return updated;
    return clear.has(item.id) ? { ...item, isFeaturedHero: false } : item;
  });

  await writeLocalArticles(nextArticles);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");

  return NextResponse.json({ article: updated });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getPreviewSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const patch = (await request.json()) as Partial<Article>;
  const articles = await readLocalArticles();

  if (!articles.some((item) => item.id === id)) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const clear = new Set(patch.isFeaturedHero ? featuredToClear(articles, id) : []);
  const nextArticles = articles.map((item) => {
    if (item.id === id) {
      return { ...item, ...patch, id: item.id, updatedAt: nowIso };
    }
    return clear.has(item.id) ? { ...item, isFeaturedHero: false } : item;
  });

  await writeLocalArticles(nextArticles);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const session = await getPreviewSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const articles = await readLocalArticles();
  const filtered = articles.filter((item) => item.id !== id);

  if (filtered.length === articles.length) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  await writeLocalArticles(filtered);
  revalidateTag("news", "max");
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
