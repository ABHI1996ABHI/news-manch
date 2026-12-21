import { EditGalleryClient } from "@/components/admin/EditGalleryClient";

interface EditGalleryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return [{ id: "gallery" }];
}

export default async function EditGalleryPage({ params }: EditGalleryPageProps) {
  const { id } = await params;
  return <EditGalleryClient id={decodeURIComponent(id)} />;
}
