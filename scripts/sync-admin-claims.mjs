// Syncs the {admin, role} custom claims from Firestore admins/{email}
// (database "news"). Storage rules use them (they can't read a named
// Firestore database). The site also syncs them automatically at every
// sign-in (/api/admin/me); this script is the manual fallback.
//
//   npm run admins:sync -- staging       (or: production, or a project id)
//
// Uses your `firebase login` session. Users listed in admins/ get admin=true
// (only if their email is verified); users no longer listed lose it.
// They must sign out and back in for the change to apply.
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const loadCjs = createRequire(import.meta.url);
const FT =
  process.env.FIREBASE_TOOLS_LIB ||
  path.join(os.homedir(), ".local/lib/node_modules/firebase-tools/lib");
const { requireAuth } = loadCjs(FT + "/requireAuth");
const apiv2 = loadCjs(FT + "/apiv2");

const ALIASES = { staging: "theunfilttered-staging", production: "theunfilttered" };
const arg = process.argv[2] || "staging";
const project = ALIASES[arg] || arg;
const database = process.env.FIRESTORE_DATABASE_ID || "news";

const mask = (email) => {
  const [user, domain] = String(email).split("@");
  return `${user.slice(0, 1)}***@${domain ?? "?"}`;
};

async function main() {
  await requireAuth({});
  const token = await apiv2.getAccessToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    "x-goog-user-project": project,
    "content-type": "application/json",
  };
  const call = async (url, init = {}) => {
    const res = await fetch(url, { headers, ...init });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status} ${body.error?.message ?? ""} (${url.split("?")[0]})`);
    return body;
  };

  // 1. Admin allowlist from Firestore.
  const list = await call(
    `https://firestore.googleapis.com/v1/projects/${project}/databases/${database}/documents/admins?pageSize=300&mask.fieldPaths=role`
  );
  // Same rules as normalizeRole() in src/lib/team.ts.
  const roleOf = (v) => (v === undefined || v === "admin" ? "owner" : v === "owner" || v === "editor" ? v : "writer");
  const roles = new Map(
    (list.documents ?? []).map((d) => [
      decodeURIComponent(d.name.split("/").pop()).toLowerCase(),
      roleOf(d.fields?.role?.stringValue),
    ])
  );
  const allow = new Set(roles.keys());
  console.log(`[${project}] ${allow.size} admin(s) in allowlist`);

  // 2. All auth users (paged).
  const users = [];
  let pageToken = "";
  do {
    const page = await call(
      `https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:batchGet?maxResults=500${pageToken ? `&nextPageToken=${pageToken}` : ""}`
    );
    users.push(...(page.users ?? []));
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);

  let granted = 0, revoked = 0, skipped = 0;
  for (const user of users) {
    const email = (user.email ?? "").toLowerCase();
    const claims = user.customAttributes ? JSON.parse(user.customAttributes) : {};
    const shouldBeAdmin = allow.has(email) && user.emailVerified === true;
    if (allow.has(email) && !user.emailVerified) {
      console.log(`  skip ${mask(email)}: email not verified`);
      skipped++;
    }
    const want = shouldBeAdmin ? { admin: true, role: roles.get(email) } : {};
    if (JSON.stringify(claims) === JSON.stringify(want)) continue;

    await call(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:update`, {
      method: "POST",
      body: JSON.stringify({ localId: user.localId, customAttributes: JSON.stringify(want) }),
    });
    if (shouldBeAdmin) { granted++; console.log(`  + ${want.role}: ${mask(email)}`); }
    else { revoked++; console.log(`  - admin claim removed: ${mask(email || user.localId)}`); }
  }

  const missing = [...allow].filter((e) => !users.some((u) => (u.email ?? "").toLowerCase() === e));
  for (const e of missing) console.log(`  note: ${mask(e)} hasn't signed in yet (run again after first sign-in)`);
  console.log(`[${project}] granted ${granted}, removed ${revoked}, skipped ${skipped}. Affected users must sign out and in again.`);
}

main().catch((err) => {
  console.error("ERR", err.message);
  process.exit(1);
});
