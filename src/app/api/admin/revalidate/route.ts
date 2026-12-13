import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession, isPreviewAuthEnabled } from "@/lib/admin-session";
import { isAdminIdToken } from "@/lib/verify-admin-token";

/** Flushes the public page cache after an article write. Admins only. */
export async function POST(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const idToken = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  const authorized = idToken
    ? await isAdminIdToken(idToken)
    : isPreviewAuthEnabled && (await getPreviewSession()) !== null;

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("news", "max");
  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
