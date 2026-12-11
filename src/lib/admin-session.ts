import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isFirebaseConfigured } from "@/lib/firebase";

export const ADMIN_COOKIE_NAME = "chronicle_admin_session";

/**
 * The cookie-based preview login exists only for local development before
 * Firebase keys are configured. Every deployed environment (staging,
 * production) has Firebase configured, so preview auth is switched off there:
 * the default credentials and the default signing secret must never grant
 * access to a deployed site.
 */
export const isPreviewAuthEnabled = !isFirebaseConfigured;

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "chronicle-local-dev-secret-change-in-production"
  );
}

export function getPreviewCredentials() {
  return {
    email: process.env.ADMIN_PREVIEW_EMAIL || "admin@chronicle.local",
    password: process.env.ADMIN_PREVIEW_PASSWORD || "admin123",
  };
}

export function verifyPreviewCredentials(
  email: string,
  password: string
): boolean {
  if (!isPreviewAuthEnabled) return false;
  const expected = getPreviewCredentials();
  return (
    email.trim().toLowerCase() === expected.email.trim().toLowerCase() &&
    password === expected.password
  );
}

function signPayload(payloadBase64: string): string {
  return createHmac("sha256", getSecret())
    .update(payloadBase64)
    .digest("base64url");
}

export function createPreviewSessionToken(email: string): string {
  const payload = JSON.stringify({
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifyPreviewSessionToken(
  token: string | undefined
): { email: string } | null {
  if (!isPreviewAuthEnabled) return null;
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { email: string; exp: number };
    if (!parsed.email || Date.now() > parsed.exp) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function getPreviewSession(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyPreviewSessionToken(token);
}
