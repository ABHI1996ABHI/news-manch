// Firebase Admin SDK for route handlers (server only).
//
// On App Hosting the SDK authenticates as the backend's service account
// (Application Default Credentials), which has the "Firebase Admin SDK
// Administrator Service Agent" role. No key files are used or needed.
import { getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
const databaseId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "news";

export const isAdminSdkConfigured = Boolean(projectId);

function adminApp(): App {
  if (!projectId) throw new Error("Firebase is not configured.");
  return getApps()[0] ?? initializeApp({ projectId });
}

export function adminAuth(): Auth {
  return getAuth(adminApp());
}

export function adminDb(): Firestore {
  return getFirestore(adminApp(), databaseId);
}
