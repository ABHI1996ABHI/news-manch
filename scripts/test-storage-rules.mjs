// Evaluates storage.rules with the Firebase Rules :test API (nothing uploaded).
// Run: npm run test:storage-rules   (needs `firebase login`)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const loadCjs = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const FT = process.env.FIREBASE_TOOLS_LIB || path.join(os.homedir(), ".local/lib/node_modules/firebase-tools/lib");
const { requireAuth } = loadCjs(FT + "/requireAuth");
const apiv2 = loadCjs(FT + "/apiv2");
const P = "theunfilttered-staging";
const rules = fs.readFileSync(process.argv[2] || path.join(here, "..", "storage.rules"), "utf8");
const obj = (p) => `/b/test-bucket/o/${p}`;
const TOTP = { sign_in_provider: "google.com", sign_in_second_factor: "totp" };
const admin = { uid: "u1", token: { email: "a@example.test", email_verified: true, admin: true, firebase: TOTP } };
const passkeyAdmin = { uid: "u1", token: { email: "a@example.test", email_verified: true, admin: true, passkey: true, firebase: { sign_in_provider: "custom" } } };
const googleOnlyAdmin = { uid: "u1", token: { email: "a@example.test", email_verified: true, admin: true, firebase: { sign_in_provider: "google.com" } } };
const forgedPasskey = { uid: "u1", token: { email: "a@example.test", email_verified: true, admin: true, passkey: true, firebase: { sign_in_provider: "google.com" } } };
const unverifiedAdmin = { uid: "u1", token: { email: "a@example.test", email_verified: false, admin: true, firebase: TOTP } };
const user = { uid: "u1", token: { email: "a@example.test", email_verified: true, firebase: TOTP } };
const img = (size, contentType = "image/webp") => ({ size, contentType, name: "x" });
const cases = [
  ["admin can upload webp to own folder", "ALLOW", { auth: admin, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["passkey session can upload", "ALLOW", { auth: passkeyAdmin, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["google-only session cannot upload", "DENY", { auth: googleOnlyAdmin, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["passkey claim on google sign-in cannot upload", "DENY", { auth: forgedPasskey, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["admin cannot upload to someone else's folder", "DENY", { auth: admin, path: obj("article-images/u2/a.webp"), method: "create", newRes: img(1000) }],
  ["admin cannot upload > 5 MB", "DENY", { auth: admin, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(6 * 1024 * 1024) }],
  ["admin cannot upload SVG", "DENY", { auth: admin, path: obj("article-images/u1/a.svg"), method: "create", newRes: img(1000, "image/svg+xml") }],
  ["admin cannot upload HTML", "DENY", { auth: admin, path: obj("article-images/u1/a.html"), method: "create", newRes: img(1000, "text/html") }],
  ["non-admin user cannot upload", "DENY", { auth: user, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["unverified admin claim cannot upload", "DENY", { auth: unverifiedAdmin, path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["anonymous cannot upload", "DENY", { path: obj("article-images/u1/a.webp"), method: "create", newRes: img(1000) }],
  ["anyone can view an image", "ALLOW", { path: obj("article-images/u1/a.webp"), method: "get" }],
  ["nobody can list images", "DENY", { path: obj("article-images/u1"), method: "list" }],
  ["admin cannot overwrite", "DENY", { auth: admin, path: obj("article-images/u1/a.webp"), method: "update", newRes: img(1000) }],
  ["anyone cannot read other paths", "DENY", { path: obj("secrets/x.json"), method: "get" }],
  ["admin cannot write other paths", "DENY", { auth: admin, path: obj("other/a.webp"), method: "create", newRes: img(1000) }],
];
await requireAuth({});
const t = await apiv2.getAccessToken();
const body = {
  source: { files: [{ name: "storage.rules", content: rules }] },
  testSuite: {
    testCases: cases.map(([, expectation, c]) => ({
      expectation,
      request: { auth: c.auth || null, path: c.path, method: c.method, time: new Date().toISOString(), ...(c.newRes ? { resource: c.newRes } : {}) },
      resource: { name: "x", size: 10, contentType: "image/webp" },
    })),
  },
};
const res = await fetch(`https://firebaserules.googleapis.com/v1/projects/${P}:test`, {
  method: "POST",
  headers: { Authorization: `Bearer ${t}`, "x-goog-user-project": P, "content-type": "application/json" },
  body: JSON.stringify(body),
});
const j = await res.json();
if (!res.ok) { console.log("HTTP", res.status, JSON.stringify(j).slice(0, 800)); process.exit(1); }
let fail = 0;
(j.testResults || []).forEach((r, i) => {
  const ok = r.state === "SUCCESS";
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", cases[i][0], ok ? "" : JSON.stringify(r.debugMessages || r).slice(0, 300));
});
console.log(fail ? `${fail} FAILED` : "ALL PASS");
process.exit(fail ? 1 : 0);
