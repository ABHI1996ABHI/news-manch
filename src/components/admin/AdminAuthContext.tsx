"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  getFirebaseProjectInfo,
  isFirebaseConfigured,
} from "@/lib/firebase";

const NOT_AUTHORIZED_MESSAGE =
  "This account is not a newsroom admin. Ask an existing admin to add your email to the admins list in Firebase.";

/**
 * Any Google account can authenticate, so a Firebase sign-in only counts as
 * an admin when admins/{lowercaseEmail} exists. Firestore rules enforce the
 * same check server-side; this keeps the UI from showing an admin session
 * that the database would reject.
 */
async function isAllowlistedAdmin(user: User): Promise<boolean> {
  const db = getFirebaseDb();
  // Unverified emails are never trusted: anyone can register an unverified
  // email/password account for any address (rules enforce this too).
  if (!db || !user.email || !user.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, "admins", user.email.toLowerCase()));
    return snap.exists();
  } catch {
    // permission-denied or network error: fail closed.
    return false;
  }
}

/** Signs the user out and throws unless they are on the admin allowlist. */
async function requireAdmin(auth: Auth, user: User): Promise<string> {
  if (user.email && (await isAllowlistedAdmin(user))) {
    return user.email;
  }
  await signOut(auth);
  throw new Error(NOT_AUTHORIZED_MESSAGE);
}

interface AdminUser {
  email: string;
  mode: "firebase" | "local-preview";
}

interface AdminAuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  firebaseInfo: ReturnType<typeof getFirebaseProjectInfo>;
  /** Set when a restored session was rejected (e.g. not on the allowlist). */
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  /** Google sign-in (supports the user's Google passkey). Firebase mode only. */
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid Firebase email or password. Make sure Email/Password auth is enabled and this user exists in Firebase Console.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many failed sign-in attempts. Please wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is disabled in your Firebase Console. Enable it under Authentication → Sign-in method.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google sign-in. Add it under Firebase Console → Authentication → Settings → Authorized domains.";
    case "auth/account-exists-with-different-credential":
      return "An account with this email already exists with a different sign-in method. Sign in with email and password instead.";
    default:
      return error instanceof Error
        ? error.message
        : "Unable to sign in. Please check your credentials.";
  }
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(() =>
    isFirebaseConfigured ? Boolean(getFirebaseAuth()) : true
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const firebaseInfo = getFirebaseProjectInfo();

  useEffect(() => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (!auth) {
        return;
      }
      let cancelled = false;
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser) {
          if (!cancelled) {
            setUser(null);
            setLoading(false);
          }
          return;
        }
        try {
          const email = await requireAdmin(auth, fbUser);
          if (!cancelled) {
            setUser({ email, mode: "firebase" });
            setAuthError(null);
          }
        } catch (err) {
          if (!cancelled) {
            setUser(null);
            setAuthError(err instanceof Error ? err.message : NOT_AUTHORIZED_MESSAGE);
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      });
      return () => {
        cancelled = true;
        unsubscribe();
      };
    }

    let cancelled = false;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { authenticated?: boolean; email?: string | null }) => {
        if (cancelled) return;
        if (data.authenticated && data.email) {
          setUser({ email: data.email, mode: "local-preview" });
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Auth is not initialized.");
      let credential;
      try {
        credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
      const adminEmail = await requireAdmin(auth, credential.user);
      setAuthError(null);
      setUser({ email: adminEmail, mode: "firebase" });
      return;
    }

    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as { error?: string; email?: string };
    if (!res.ok) {
      throw new Error(data.error || "Invalid credentials.");
    }
    setUser({ email: data.email ?? email.trim(), mode: "local-preview" });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const auth = isFirebaseConfigured ? getFirebaseAuth() : null;
    if (!auth) {
      throw new Error("Google sign-in needs Firebase to be configured.");
    }
    const provider = new GoogleAuthProvider();
    // Always show the account chooser so editors can pick the right account.
    provider.setCustomParameters({ prompt: "select_account" });
    let credential;
    try {
      credential = await signInWithPopup(auth, provider);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
    const adminEmail = await requireAdmin(auth, credential.user);
    setAuthError(null);
    setUser({ email: adminEmail, mode: "firebase" });
  }, []);

  const signOutAdmin = useCallback(async () => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (auth) {
        await signOut(auth);
      }
      setUser(null);
      return;
    }

    await fetch("/api/admin/auth", { method: "DELETE" });
    setUser(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        loading,
        firebaseInfo,
        authError,
        signIn,
        signInWithGoogle,
        signOutAdmin,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
