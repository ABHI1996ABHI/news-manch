/**
 * Verifies that a Firebase ID token belongs to an allowlisted, verified admin.
 *
 * Rather than bundling the Admin SDK, we ask Firestore to read the caller's
 * own admins/{email} doc *with the caller's token*. Google validates the
 * token signature/expiry, and the security rules only allow that read for a
 * verified email that is on the allowlist. Any failure → not an admin.
 */
export async function isAdminIdToken(idToken: string): Promise<boolean> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "news";
  if (!projectId || !idToken || idToken.length > 4096) return false;

  // The email is only used to build the doc path; it is not trusted —
  // a forged token is rejected by Firestore before the rules run.
  let email: unknown;
  try {
    const payload = idToken.split(".")[1];
    email = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")).email;
  } catch {
    return false;
  }
  if (typeof email !== "string" || !email) return false;

  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(databaseId)}/documents/admins/` +
    encodeURIComponent(email.toLowerCase());
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
