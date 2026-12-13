import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/caller";
import { isAdminSdkConfigured } from "@/lib/server/admin-sdk";
import { NO_STORE, readJson } from "@/lib/server/http";
import { verifyAuthentication } from "@/lib/server/passkeys";

export async function POST(request: Request) {
  try {
    if (!isAdminSdkConfigured) {
      return NextResponse.json({ error: "Passkeys need Firebase." }, { status: 503 });
    }
    const token = await verifyAuthentication(request, await readJson(request));
    return NextResponse.json({ token }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
