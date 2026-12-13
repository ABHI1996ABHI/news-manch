// Newsroom team model, shared by the admin UI and the server routes.
//
// Access lives in Firestore admins/{lowercaseEmail} = { role, name, ... }.
// Only the server (Admin SDK, owner-only API) writes that collection; the
// Firestore rules read the role to decide who may publish.

export type TeamRole = "owner" | "editor" | "writer";

export const TEAM_ROLES: { value: TeamRole; label: string; description: string }[] = [
  {
    value: "owner",
    label: "Owner",
    description: "Everything, including adding and removing team members.",
  },
  {
    value: "editor",
    label: "Editor",
    description: "Write, publish, schedule and delete stories; manage authors.",
  },
  {
    value: "writer",
    label: "Writer",
    description: "Write and edit drafts only. An editor publishes them.",
  },
];

/**
 * Entries created before roles existed were full admins: they have no role
 * or role "admin", and both mean owner. Anything else unrecognised gets the
 * least privilege. Keep in sync with teamRole() in firestore.rules.
 */
export function normalizeRole(value: unknown): TeamRole {
  if (value === undefined || value === null || value === "admin") return "owner";
  return value === "owner" || value === "editor" ? value : "writer";
}

export function isTeamRole(value: unknown): value is TeamRole {
  return value === "owner" || value === "editor" || value === "writer";
}

export function roleLabel(role: TeamRole): string {
  return TEAM_ROLES.find((r) => r.value === role)?.label ?? role;
}

/** Owners and editors publish; writers only save drafts. */
export function canPublish(role: TeamRole | undefined): boolean {
  return role === "owner" || role === "editor";
}

const EMAIL_PATTERN = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && EMAIL_PATTERN.test(email) ? email : null;
}

export interface TeamMember {
  email: string;
  name: string;
  role: TeamRole;
  addedAt: string | null;
  addedBy: string | null;
  /** False until the person signs in for the first time. */
  hasSignedIn: boolean;
  lastSignInAt: string | null;
  authenticatorApp: boolean;
  passkeys: number;
  disabled: boolean;
}

export interface PasskeySummary {
  id: string;
  name: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  backedUp: boolean;
}

/** What /api/admin/me returns for the signed-in person. */
export interface AdminSessionInfo {
  email: string;
  name: string;
  role: TeamRole;
  /** Signed in with a second factor (authenticator code or passkey). */
  strong: boolean;
  authenticatorApp: boolean;
  passkeys: number;
  /** Custom claims changed; the client must refresh its ID token. */
  claimsUpdated: boolean;
}
