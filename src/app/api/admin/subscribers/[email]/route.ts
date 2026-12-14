import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { removeSubscriber } from "@/lib/server/newsletter";
import { requireStaff } from "@/lib/server/staff";

export async function DELETE(request: Request, { params }: { params: Promise<{ email: string }> }) {
  try {
    await requireStaff(request, ["owner", "editor"]);
    await removeSubscriber((await params).email);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
