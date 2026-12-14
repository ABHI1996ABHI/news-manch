// Newsletter sign-ups (server only).
//
// Readers never write to the database directly: the public route validates
// the email and stores it with the Admin SDK in subscribers/{email}, which
// the Firestore rules keep closed to all clients. Without Firebase (local
// preview) the list lives in .data/local-newsletter.json.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeEmail } from "@/lib/team";
import { adminDb, isAdminSdkConfigured } from "@/lib/server/admin-sdk";
import { HttpError } from "@/lib/server/caller";

export interface Subscriber {
  email: string;
  createdAt: string;
  source: string;
}

const COLLECTION = "subscribers";
const LOCAL_FILE = path.join(process.cwd(), ".data", "local-newsletter.json");
const SOURCES = new Set(["footer", "article", "header"]);

async function readLocal(): Promise<Subscriber[]> {
  try {
    return JSON.parse(await readFile(LOCAL_FILE, "utf8")) as Subscriber[];
  } catch {
    return [];
  }
}

async function writeLocal(list: Subscriber[]) {
  await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(list, null, 2));
}

/** Adds an email. Already-subscribed emails succeed quietly (no leak). */
export async function subscribe(rawEmail: unknown, rawSource: unknown): Promise<void> {
  const email = normalizeEmail(rawEmail);
  if (!email) throw new HttpError(400, "Please enter a valid email address.");
  const source = typeof rawSource === "string" && SOURCES.has(rawSource) ? rawSource : "footer";
  const record: Subscriber = { email, createdAt: new Date().toISOString(), source };

  if (!isAdminSdkConfigured) {
    const list = await readLocal();
    if (!list.some((s) => s.email === email)) await writeLocal([...list, record]);
    return;
  }
  try {
    await adminDb().collection(COLLECTION).doc(email).create(record);
  } catch (err) {
    // ALREADY_EXISTS (gRPC code 6) means they're on the list: fine.
    if ((err as { code?: number }).code !== 6) throw err;
  }
}

export async function listSubscribers(): Promise<Subscriber[]> {
  const list = isAdminSdkConfigured
    ? (await adminDb().collection(COLLECTION).get()).docs.map((d) => d.data() as Subscriber)
    : await readLocal();
  return list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function removeSubscriber(rawEmail: unknown): Promise<void> {
  let raw = rawEmail;
  if (typeof raw === "string") {
    try {
      raw = decodeURIComponent(raw);
    } catch {
      // keep as-is
    }
  }
  const email = normalizeEmail(raw);
  if (!email) throw new HttpError(400, "Invalid email address.");
  if (!isAdminSdkConfigured) {
    await writeLocal((await readLocal()).filter((s) => s.email !== email));
    return;
  }
  await adminDb().collection(COLLECTION).doc(email).delete();
}

// --- Simple per-instance rate limit for the public form -------------------

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function checkRateLimit(key: string): void {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    throw new HttpError(429, "Too many attempts. Please try again in a few minutes.");
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
}
