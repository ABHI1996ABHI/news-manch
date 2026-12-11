import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST() {
  revalidateTag("news", "max");
  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
