// Authenticates API callers from their Firebase ID token (server only).
import { NextResponse } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import { normalizeRole, type TeamRole } from "@/lib/team";
import { adminAuth, adminDb, isAdminSdkConfigured } from "@/lib/server/admin-sdk";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

/** Turns thrown errors into JSON responses without leaking internals. */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return NextResponse.json(
      { error: err.message, ...(err.code ? { code: err.code } : {}) },
      { status: err.status }
    );
  }
  console.error("[api] unexpected error", err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/**
 * A session counts as "strong" (two-step) when the person signed in with
 * Google + an authenticator-app code, or with one of their passkeys. The
 * `passkey` claim only ever comes from the custom token our passkey route
 * mints, so it is only trusted on a custom-token sign-in.
 * Keep in sync with isStrongAuth() in firestore.rules and storage.rules.
 */
export function isStrongToken(token: DecodedIdToken): boolean {
  const fb = token.firebase as { sign_in_provider?: string; sign_in_second_factor?: string };
  if (fb?.sign_in_second_factor === "totp") return true;
  return fb?.sign_in_provider === "custom" && token.passkey === true;
}

export interface Caller {
  uid: string;
  email: string;
  name: string;
  role: TeamRole;
  strong: boolean;
  token: DecodedIdToken;
}

interface CallerOptions {
  /** Require a two-step session (default true). */
  strong?: boolean;
  roles?: TeamRole[];
}

export function bearerToken(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  return token.length > 0 && token.length <= 4096 ? token : "";
}

export async function requireCaller(
  request: Request,
  { strong = true, roles }: CallerOptions = {}
): Promise<Caller> {
  if (!isAdminSdkConfigured) {
    throw new HttpError(503, "Team features need Firebase to be configured.");
  }
  const idToken = bearerToken(request);
  if (!idToken) throw new HttpError(401, "Please sign in again.");

  let token: DecodedIdToken;
  try {
    // checkRevoked: removed members are signed out everywhere at once.
    token = await adminAuth().verifyIdToken(idToken, true);
  } catch {
    throw new HttpError(401, "Your session has expired. Please sign in again.");
  }
  if (!token.email || token.email_verified !== true) {
    throw new HttpError(403, "This account is not on the newsroom team.");
  }

  const email = token.email.toLowerCase();
  const snap = await adminDb().doc(`admins/${email}`).get();
  if (!snap.exists) {
    throw new HttpError(403, "This account is not on the newsroom team.");
  }

  const caller: Caller = {
    uid: token.uid,
    email,
    name: typeof snap.get("name") === "string" ? snap.get("name") : "",
    role: normalizeRole(snap.get("role")),
    strong: isStrongToken(token),
    token,
  };

  if (strong && !caller.strong) {
    throw new HttpError(
      403,
      "Sign in with your authenticator code or a passkey to do this.",
      "second-factor-required"
    );
  }
  if (roles && !roles.includes(caller.role)) {
    throw new HttpError(403, "Your role does not allow this.");
  }
  return caller;
}

/** Custom claims used by Storage rules (they cannot read Firestore). */
export function claimsFor(role: TeamRole) {
  return { admin: true, role };
}
