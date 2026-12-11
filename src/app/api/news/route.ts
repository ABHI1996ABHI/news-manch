import { NextRequest, NextResponse } from "next/server";
import {
  getAllArticles,
  getArticlesByCategory,
  getCategoryBySlug,
} from "@/lib/news-service";

export async function GET(request: NextRequest) {
  const categoryParam = request.nextUrl.searchParams.get("category");

  if (categoryParam) {
    const category = await getCategoryBySlug(categoryParam);
    if (!category) {
      return NextResponse.json(
        { error: `Unknown category: ${categoryParam}` },
        { status: 404 }
      );
    }

    const articles = await getArticlesByCategory(category.slug);
    return NextResponse.json({
      category,
      count: articles.length,
      articles,
    });
  }

  const articles = await getAllArticles();
  return NextResponse.json({
    count: articles.length,
    articles,
  });
}
