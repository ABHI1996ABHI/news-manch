import { NextResponse, connection } from "next/server";
import { errorResponse } from "@/lib/server/caller";
import { NO_STORE } from "@/lib/server/http";
import { listSubscribers } from "@/lib/server/newsletter";
import { requireStaff } from "@/lib/server/staff";

export async function GET(request: Request) {
  await connection();
  try {
    await requireStaff(request, ["owner", "editor"]);
    return NextResponse.json({ subscribers: await listSubscribers() }, { headers: NO_STORE });
  } catch (err) {
    return errorResponse(err);
  }
}
