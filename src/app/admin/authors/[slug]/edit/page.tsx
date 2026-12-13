import { EditAuthorClient } from "@/components/admin/EditAuthorClient";

interface EditAuthorPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return [{ slug: "author" }];
}

export default async function EditAuthorPage({ params }: EditAuthorPageProps) {
  const { slug } = await params;
  return <EditAuthorClient slug={decodeURIComponent(slug)} />;
}
