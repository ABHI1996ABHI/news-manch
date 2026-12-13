import { NextResponse } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { sessionInfo } from "@/lib/server/team";

/** Who am I + security status. Two-step not required (used during setup). */
export async function POST(request: Request) {
  try {
    const caller = await requireCaller(request, { strong: false });
    return NextResponse.json(await sessionInfo(caller), { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
