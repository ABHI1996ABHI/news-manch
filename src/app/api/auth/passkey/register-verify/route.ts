import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE, readJson } from "@/lib/server/http";
import { verifyRegistration } from "@/lib/server/passkeys";

export async function POST(request: Request) {
  try {
    const caller = await requireCaller(request, { strong: false });
    const passkey = await verifyRegistration(caller, request, await readJson(request));
    return NextResponse.json({ passkey }, { status: 201, headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
