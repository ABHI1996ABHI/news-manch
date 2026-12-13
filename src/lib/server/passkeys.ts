// Passkey (WebAuthn) registration and sign-in for newsroom members (server only).
//
// Firebase Auth has no built-in passkeys, so the server verifies the passkey
// and then mints a Firebase custom token carrying `passkey: true`. The
// Firestore and Storage rules accept that claim as a two-step sign-in.
//
// Data (server-only; the rules deny all client access):
//   passkeys/{credentialId}          public key, counter, owner uid
//   webauthnChallenges/{randomId}    one-time challenge, expires in 5 minutes
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { Timestamp } from "firebase-admin/firestore";
import { siteConfig } from "@/config/site";
import type { PasskeySummary } from "@/lib/team";
import { adminAuth, adminDb } from "@/lib/server/admin-sdk";
import { HttpError, type Caller } from "@/lib/server/caller";

const PASSKEYS = "passkeys";
const CHALLENGES = "webauthnChallenges";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_PASSKEYS_PER_USER = 10;
/** First-time setup without a second factor must follow a fresh sign-in. */
const BOOTSTRAP_MAX_AGE_S = 10 * 60;
const CREDENTIAL_ID = /^[A-Za-z0-9_-]{16,1023}$/;
const CHALLENGE_ID = /^[A-Za-z0-9]{20}$/;

interface StoredPasskey {
  uid: string;
  email: string;
  publicKey: string;
  counter: number;
  transports?: string[];
  backedUp?: boolean;
  name?: string;
  createdAt?: string;
  lastUsedAt?: string | null;
}

/**
 * The site origin passkeys are bound to. Only the configured site URL (and
 * localhost during `next dev`) is accepted, whatever the request claims.
 */
function relyingParty(request: Request): { origin: string; rpID: string } {
  const allowed = new Set<string>();
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) {
    try {
      allowed.add(new URL(site).origin);
    } catch {
      // ignore a malformed setting
    }
  }
  const origin = request.headers.get("origin") ?? "";
  const isLocalDev =
    process.env.NODE_ENV !== "production" && /^http:\/\/localhost(:\d+)?$/.test(origin);
  if (!allowed.has(origin) && !isLocalDev) {
    throw new HttpError(400, "Passkeys only work on the newsroom's own web address.");
  }
  return { origin, rpID: new URL(origin).hostname };
}

async function saveChallenge(challenge: string, kind: "register" | "login", uid?: string) {
  const ref = adminDb().collection(CHALLENGES).doc();
  await ref.set({
    challenge,
    kind,
    ...(uid ? { uid } : {}),
    expiresAt: Timestamp.fromMillis(Date.now() + CHALLENGE_TTL_MS),
  });
  return ref.id;
}

/** Reads and deletes a challenge in one transaction so it can't be replayed. */
async function takeChallenge(
  challengeId: unknown,
  kind: "register" | "login",
  uid?: string
): Promise<string> {
  if (typeof challengeId !== "string" || !CHALLENGE_ID.test(challengeId)) {
    throw new HttpError(400, "That request has expired. Please try again.");
  }
  const db = adminDb();
  const ref = db.collection(CHALLENGES).doc(challengeId);
  const data = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    tx.delete(ref);
    return snap.data() ?? null;
  });
  const expired =
    !data ||
    data.kind !== kind ||
    (uid !== undefined && data.uid !== uid) ||
    !(data.expiresAt instanceof Timestamp) ||
    data.expiresAt.toMillis() < Date.now() ||
    typeof data.challenge !== "string";
  if (expired) throw new HttpError(400, "That request has expired. Please try again.");
  return data.challenge as string;
}

function toSummary(id: string, data: StoredPasskey): PasskeySummary {
  return {
    id,
    name: data.name || "Passkey",
    createdAt: data.createdAt ?? null,
    lastUsedAt: data.lastUsedAt ?? null,
    backedUp: Boolean(data.backedUp),
  };
}

async function storedPasskeysFor(uid: string) {
  const snap = await adminDb().collection(PASSKEYS).where("uid", "==", uid).get();
  return snap.docs.map((d) => ({ id: d.id, data: d.data() as StoredPasskey }));
}

export async function listPasskeys(uid: string): Promise<PasskeySummary[]> {
  const items = await storedPasskeysFor(uid);
  return items
    .map(({ id, data }) => toSummary(id, data))
    .sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
}

/** Passkey counts per uid (for the team list). */
export async function passkeyCounts(): Promise<Map<string, number>> {
  const snap = await adminDb().collection(PASSKEYS).select("uid").get();
  const counts = new Map<string, number>();
  for (const d of snap.docs) {
    const uid = d.get("uid");
    if (typeof uid === "string") counts.set(uid, (counts.get(uid) ?? 0) + 1);
  }
  return counts;
}

export async function deleteAllPasskeys(uid: string): Promise<void> {
  const items = await storedPasskeysFor(uid);
  const batch = adminDb().batch();
  items.forEach(({ id }) => batch.delete(adminDb().collection(PASSKEYS).doc(id)));
  if (items.length) await batch.commit();
}

export async function deletePasskey(caller: Caller, id: unknown): Promise<void> {
  if (typeof id !== "string" || !CREDENTIAL_ID.test(id)) {
    throw new HttpError(404, "Passkey not found.");
  }
  const ref = adminDb().collection(PASSKEYS).doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.get("uid") !== caller.uid) {
    throw new HttpError(404, "Passkey not found.");
  }
  await ref.delete();
}

async function hasSecondFactor(uid: string, passkeys: number): Promise<boolean> {
  if (passkeys > 0) return true;
  const user = await adminAuth().getUser(uid);
  return (user.multiFactor?.enrolledFactors ?? []).length > 0;
}

export async function registrationOptions(caller: Caller, request: Request) {
  const rp = relyingParty(request);
  const existing = await storedPasskeysFor(caller.uid);

  // Once someone has a second factor, adding another one needs a two-step
  // session; otherwise a stolen Google login could add its own passkey.
  if (!caller.strong) {
    if (await hasSecondFactor(caller.uid, existing.length)) {
      throw new HttpError(
        403,
        "Sign in with your authenticator code or an existing passkey to add another passkey.",
        "second-factor-required"
      );
    }
    const age = Date.now() / 1000 - (caller.token.auth_time ?? 0);
    if (age > BOOTSTRAP_MAX_AGE_S) {
      throw new HttpError(401, "For your security, sign out and sign in again, then add the passkey.", "recent-login-required");
    }
  }
  if (existing.length >= MAX_PASSKEYS_PER_USER) {
    throw new HttpError(400, `You can have up to ${MAX_PASSKEYS_PER_USER} passkeys. Remove one first.`);
  }

  const options = await generateRegistrationOptions({
    rpName: siteConfig.name,
    rpID: rp.rpID,
    userName: caller.email,
    userID: new TextEncoder().encode(caller.uid),
    userDisplayName: caller.name || caller.email,
    attestationType: "none",
    excludeCredentials: existing.map(({ id, data }) => ({ id, transports: data.transports })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  const challengeId = await saveChallenge(options.challenge, "register", caller.uid);
  return { options, challengeId };
}

function cleanName(value: unknown): string {
  const name = typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  return name || "Passkey";
}

export async function verifyRegistration(
  caller: Caller,
  request: Request,
  body: { challengeId?: unknown; response?: unknown; name?: unknown }
): Promise<PasskeySummary> {
  const rp = relyingParty(request);
  const challenge = await takeChallenge(body.challengeId, "register", caller.uid);
  if (!body.response || typeof body.response !== "object") {
    throw new HttpError(400, "The passkey response was missing.");
  }

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: body.response as RegistrationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
  } catch {
    throw new HttpError(400, "That passkey could not be verified. Please try again.");
  }
  if (!verification.verified || !verification.registrationInfo) {
    throw new HttpError(400, "That passkey could not be verified. Please try again.");
  }

  const { credential, credentialBackedUp } = verification.registrationInfo;
  if (!CREDENTIAL_ID.test(credential.id)) {
    throw new HttpError(400, "This passkey type is not supported.");
  }
  const data: StoredPasskey = {
    uid: caller.uid,
    email: caller.email,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports ?? [],
    backedUp: credentialBackedUp,
    name: cleanName(body.name),
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  };
  try {
    await adminDb().collection(PASSKEYS).doc(credential.id).create(data);
  } catch {
    throw new HttpError(409, "This passkey is already registered.");
  }
  return toSummary(credential.id, data);
}

export async function authenticationOptions(request: Request) {
  const rp = relyingParty(request);
  // No allowCredentials: the browser offers the passkeys it has for this site.
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
  });
  const challengeId = await saveChallenge(options.challenge, "login");
  return { options, challengeId };
}

const SIGN_IN_FAILED = "That passkey isn't set up for the newsroom. Sign in with Google instead.";

/** Verifies a passkey sign-in and returns a Firebase custom token. */
export async function verifyAuthentication(
  request: Request,
  body: { challengeId?: unknown; response?: unknown }
): Promise<string> {
  const rp = relyingParty(request);
  const challenge = await takeChallenge(body.challengeId, "login");
  const response = body.response as AuthenticationResponseJSON | undefined;
  if (!response || typeof response !== "object" || typeof response.id !== "string" || !CREDENTIAL_ID.test(response.id)) {
    throw new HttpError(401, SIGN_IN_FAILED);
  }

  const ref = adminDb().collection(PASSKEYS).doc(response.id);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpError(401, SIGN_IN_FAILED);
  const stored = snap.data() as StoredPasskey;

  // The authenticator returns the user handle we registered (the uid).
  const handle = response.response?.userHandle;
  if (handle) {
    let decoded = "";
    try {
      decoded = Buffer.from(handle, "base64url").toString("utf8");
    } catch {
      decoded = "";
    }
    if (decoded !== stored.uid) throw new HttpError(401, SIGN_IN_FAILED);
  }

  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
      credential: {
        id: response.id,
        publicKey: new Uint8Array(Buffer.from(stored.publicKey, "base64url")),
        counter: stored.counter ?? 0,
        transports: stored.transports,
      },
    });
  } catch {
    throw new HttpError(401, SIGN_IN_FAILED);
  }
  if (!verification.verified) throw new HttpError(401, SIGN_IN_FAILED);

  await ref.update({
    counter: verification.authenticationInfo.newCounter,
    lastUsedAt: new Date().toISOString(),
  });

  // Still on the team, with an active, verified account?
  let user;
  try {
    user = await adminAuth().getUser(stored.uid);
  } catch {
    throw new HttpError(401, SIGN_IN_FAILED);
  }
  const email = user.email?.toLowerCase();
  if (user.disabled || !email || !user.emailVerified) {
    throw new HttpError(403, "This account can't sign in. Ask a newsroom owner for help.");
  }
  const member = await adminDb().doc(`admins/${email}`).get();
  if (!member.exists) {
    throw new HttpError(403, "This account is no longer on the newsroom team.");
  }

  return adminAuth().createCustomToken(stored.uid, { passkey: true });
}
