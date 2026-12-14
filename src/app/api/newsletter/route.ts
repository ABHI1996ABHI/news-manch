import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/server/caller";
import { NO_STORE, readJson } from "@/lib/server/http";
import { checkRateLimit, subscribe } from "@/lib/server/newsletter";

/** Public newsletter sign-up. */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    // Honeypot: real readers never see or fill this field.
    if (typeof body.company === "string" && body.company.trim()) {
      return NextResponse.json({ ok: true }, { headers: NO_STORE });
    }
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    checkRateLimit(ip);
    await subscribe(body.email, body.source);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
