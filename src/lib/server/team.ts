// Newsroom team management (server only; owners only).
import type { UserRecord } from "firebase-admin/auth";
import {
  isTeamRole,
  normalizeEmail,
  normalizeRole,
  type AdminSessionInfo,
  type TeamMember,
  type TeamRole,
} from "@/lib/team";
import { adminAuth, adminDb } from "@/lib/server/admin-sdk";
import { HttpError, claimsFor, type Caller } from "@/lib/server/caller";
import { deleteAllPasskeys, listPasskeys, passkeyCounts } from "@/lib/server/passkeys";

const admins = () => adminDb().collection("admins");

function cleanName(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 120) : "";
}

async function userByEmail(email: string): Promise<UserRecord | null> {
  try {
    return await adminAuth().getUserByEmail(email);
  } catch {
    return null;
  }
}

function hasAuthenticatorApp(user: UserRecord | null | undefined): boolean {
  return (user?.multiFactor?.enrolledFactors ?? []).some((f) => f.factorId === "totp");
}

/** Sets {admin, role} claims, or clears them. Returns true if they changed. */
async function syncClaims(user: UserRecord, role: TeamRole | null): Promise<boolean> {
  const current = user.customClaims ?? {};
  const next = role ? claimsFor(role) : null;
  const same = next
    ? current.admin === true && current.role === next.role && Object.keys(current).length === 2
    : Object.keys(current).length === 0;
  if (same) return false;
  await adminAuth().setCustomUserClaims(user.uid, next);
  return true;
}

/**
 * Called after every sign-in (two-step not required): keeps the person's
 * claims in step with their team entry and reports their security setup.
 */
export async function sessionInfo(caller: Caller): Promise<AdminSessionInfo> {
  const user = await adminAuth().getUser(caller.uid);
  const [claimsUpdated, passkeys] = await Promise.all([
    syncClaims(user, caller.role),
    listPasskeys(caller.uid),
  ]);
  return {
    email: caller.email,
    name: caller.name,
    role: caller.role,
    strong: caller.strong,
    authenticatorApp: hasAuthenticatorApp(user),
    passkeys: passkeys.length,
    claimsUpdated,
  };
}

export async function listMembers(): Promise<TeamMember[]> {
  const [snap, counts] = await Promise.all([admins().get(), passkeyCounts()]);
  const emails = snap.docs.map((d) => d.id.toLowerCase());

  const users = new Map<string, UserRecord>();
  for (let i = 0; i < emails.length; i += 100) {
    const result = await adminAuth().getUsers(emails.slice(i, i + 100).map((email) => ({ email })));
    result.users.forEach((u) => u.email && users.set(u.email.toLowerCase(), u));
  }

  return snap.docs
    .map((d) => {
      const email = d.id.toLowerCase();
      const user = users.get(email);
      return {
        email,
        name: cleanName(d.get("name")) || user?.displayName || "",
        role: normalizeRole(d.get("role")),
        addedAt: typeof d.get("addedAt") === "string" ? d.get("addedAt") : null,
        addedBy: typeof d.get("addedBy") === "string" ? d.get("addedBy") : null,
        hasSignedIn: Boolean(user?.metadata.lastSignInTime),
        lastSignInAt: user?.metadata.lastSignInTime
          ? new Date(user.metadata.lastSignInTime).toISOString()
          : null,
        authenticatorApp: hasAuthenticatorApp(user),
        passkeys: user ? counts.get(user.uid) ?? 0 : 0,
        disabled: Boolean(user?.disabled),
      } satisfies TeamMember;
    })
    .sort((a, b) => a.email.localeCompare(b.email));
}

async function ownerCount(): Promise<number> {
  const snap = await admins().get();
  return snap.docs.filter((d) => normalizeRole(d.get("role")) === "owner").length;
}

export async function addMember(
  caller: Caller,
  body: { email?: unknown; name?: unknown; role?: unknown }
): Promise<void> {
  const email = normalizeEmail(body.email);
  if (!email) throw new HttpError(400, "Enter a valid email address.");
  if (!isTeamRole(body.role)) throw new HttpError(400, "Choose a role.");

  try {
    await admins().doc(email).create({
      email,
      name: cleanName(body.name),
      role: body.role,
      addedBy: caller.email,
      addedAt: new Date().toISOString(),
    });
  } catch {
    throw new HttpError(409, "This person is already on the team.");
  }
  const user = await userByEmail(email);
  if (user) await syncClaims(user, body.role);
}

function targetEmail(value: unknown): string {
  let raw = value;
  if (typeof value === "string") {
    try {
      raw = decodeURIComponent(value);
    } catch {
      raw = value;
    }
  }
  const email = normalizeEmail(raw);
  if (!email) throw new HttpError(400, "Invalid email address.");
  return email;
}

export async function updateMember(
  caller: Caller,
  rawEmail: unknown,
  body: { role?: unknown; name?: unknown }
): Promise<void> {
  const email = targetEmail(rawEmail);
  const ref = admins().doc(email);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpError(404, "This person is not on the team.");

  const patch: Record<string, string> = {};
  if (body.name !== undefined) patch.name = cleanName(body.name);
  if (body.role !== undefined) {
    if (!isTeamRole(body.role)) throw new HttpError(400, "Choose a role.");
    const current = normalizeRole(snap.get("role"));
    if (current === "owner" && body.role !== "owner" && (await ownerCount()) <= 1) {
      throw new HttpError(400, "The newsroom needs at least one owner. Make someone else an owner first.");
    }
    patch.role = body.role;
  }
  if (!Object.keys(patch).length) return;

  await ref.update({ ...patch, updatedBy: caller.email, updatedAt: new Date().toISOString() });
  if (patch.role) {
    const user = await userByEmail(email);
    if (user) await syncClaims(user, patch.role as TeamRole);
  }
}

export async function removeMember(caller: Caller, rawEmail: unknown): Promise<void> {
  const email = targetEmail(rawEmail);
  if (email === caller.email) {
    throw new HttpError(400, "You can't remove yourself. Ask another owner to do it.");
  }
  const ref = admins().doc(email);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpError(404, "This person is not on the team.");
  if (normalizeRole(snap.get("role")) === "owner" && (await ownerCount()) <= 1) {
    throw new HttpError(400, "The newsroom needs at least one owner.");
  }

  await ref.delete();
  const user = await userByEmail(email);
  if (user) {
    // Rules stop them at once (no admins entry); this also ends their
    // sessions and passkeys so nothing lingers.
    await syncClaims(user, null);
    await adminAuth().revokeRefreshTokens(user.uid);
    await deleteAllPasskeys(user.uid);
  }
}

/** For a lost phone/laptop: clears 2FA and passkeys and signs them out. */
export async function resetMemberSecurity(caller: Caller, rawEmail: unknown): Promise<void> {
  const email = targetEmail(rawEmail);
  if (email === caller.email) {
    throw new HttpError(400, "Manage your own sign-in methods on the Security page.");
  }
  const snap = await admins().doc(email).get();
  if (!snap.exists) throw new HttpError(404, "This person is not on the team.");
  const user = await userByEmail(email);
  if (!user) throw new HttpError(400, "This person hasn't signed in yet, so there is nothing to reset.");

  await adminAuth().updateUser(user.uid, { multiFactor: { enrolledFactors: null } });
  await deleteAllPasskeys(user.uid);
  await adminAuth().revokeRefreshTokens(user.uid);
}
