import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  createPreviewSessionToken,
  getPreviewSession,
  isPreviewAuthEnabled,
  verifyPreviewCredentials,
} from "@/lib/admin-session";
import { isFirebaseConfigured } from "@/lib/firebase";

export async function GET() {
  const session = await getPreviewSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email ?? null,
    firebaseConfigured: isFirebaseConfigured,
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const email = body.email ?? "";
  const password = body.password ?? "";

  if (!isPreviewAuthEnabled) {
    return NextResponse.json(
      { error: "Preview login is disabled. Sign in with Firebase Auth." },
      { status: 403 }
    );
  }

  if (!verifyPreviewCredentials(email, password)) {
    return NextResponse.json(
      { error: "Invalid admin email or password." },
      { status: 401 }
    );
  }

  const token = createPreviewSessionToken(email.trim());
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({
    authenticated: true,
    email: email.trim(),
  });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return NextResponse.json({ authenticated: false });
}
