import { NextResponse, connection } from "next/server";
import { errorResponse, requireCaller } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { listPasskeys } from "@/lib/server/passkeys";

/** The signed-in person's own passkeys (allowed during setup). */
export async function GET(request: Request) {
  await connection(); // per-request only, never prerendered
  try {
    const caller = await requireCaller(request, { strong: false });
    return NextResponse.json({ passkeys: await listPasskeys(caller.uid) }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
