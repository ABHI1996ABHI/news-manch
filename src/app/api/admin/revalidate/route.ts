import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPreviewSession, isPreviewAuthEnabled } from "@/lib/admin-session";
import { bearerToken, requireCaller } from "@/lib/server/caller";

/** Flushes the public page cache after an article write. Team members only. */
export async function POST(request: NextRequest) {
  let authorized = false;
  if (bearerToken(request)) {
    // Any role, but only from a two-step session (same as the rules).
    authorized = await requireCaller(request).then(
      () => true,
      () => false
    );
  } else {
    authorized = isPreviewAuthEnabled && (await getPreviewSession()) !== null;
  }

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("news", "max");
  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
