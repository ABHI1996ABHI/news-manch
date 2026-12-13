import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { resetMemberSecurity } from "@/lib/server/team";

export async function POST(request: Request, { params }: { params: Promise<{ email: string }> }) {
  try {
    const caller = await requireCaller(request, { roles: ["owner"] });
    await resetMemberSecurity(caller, (await params).email);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
