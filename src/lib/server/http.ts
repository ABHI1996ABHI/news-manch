import { HttpError } from "@/lib/server/caller";

/** Parses a small JSON request body (64 KB max). */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 64 * 1024) throw new HttpError(413, "Request too large.");
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : {};
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
}

export const NO_STORE = { "Cache-Control": "no-store" };
