import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE, readJson } from "@/lib/server/http";
import { removeMember, updateMember } from "@/lib/server/team";

type Params = { params: Promise<{ email: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const caller = await requireCaller(request, { roles: ["owner"] });
    await updateMember(caller, (await params).email, await readJson(request));
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const caller = await requireCaller(request, { roles: ["owner"] });
    await removeMember(caller, (await params).email);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
