import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { registrationOptions } from "@/lib/server/passkeys";

export async function POST(request: Request) {
  try {
    // Two-step is checked inside: only first-time setup may skip it.
    const caller = await requireCaller(request, { strong: false });
    return NextResponse.json(await registrationOptions(caller, request), { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
