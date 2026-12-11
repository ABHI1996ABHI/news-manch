import { ARTICLES } from "@/data/mock-news";
import { EditArticleClient } from "@/components/admin/EditArticleClient";

interface EditArticlePageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return ARTICLES.slice(0, 1).map((article) => ({ id: article.id }));
}

export default async function EditArticlePage({
  params,
}: EditArticlePageProps) {
  const { id } = await params;
  return <EditArticleClient articleId={id} />;
}
