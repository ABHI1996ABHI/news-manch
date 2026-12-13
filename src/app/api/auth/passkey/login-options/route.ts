import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/caller";
import { isAdminSdkConfigured } from "@/lib/server/admin-sdk";
import { NO_STORE } from "@/lib/server/http";
import { authenticationOptions } from "@/lib/server/passkeys";

export async function POST(request: Request) {
  try {
    if (!isAdminSdkConfigured) {
      return NextResponse.json({ error: "Passkeys need Firebase." }, { status: 503 });
    }
    return NextResponse.json(await authenticationOptions(request), { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
