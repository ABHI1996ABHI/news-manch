import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { deletePasskey } from "@/lib/server/passkeys";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const caller = await requireCaller(request);
    await deletePasskey(caller, (await params).id);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
