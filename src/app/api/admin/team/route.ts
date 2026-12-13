import { NextResponse, connection } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE, readJson } from "@/lib/server/http";
import { addMember, listMembers } from "@/lib/server/team";

export async function GET(request: Request) {
  await connection(); // per-request only, never prerendered
  try {
    await requireCaller(request, { roles: ["owner"] });
    return NextResponse.json({ members: await listMembers() }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const caller = await requireCaller(request, { roles: ["owner"] });
    await addMember(caller, await readJson(request));
    return NextResponse.json({ ok: true }, { status: 201, headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
