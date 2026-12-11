"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  getFirebaseAuth,
  getFirebaseProjectInfo,
  isFirebaseConfigured,
} from "@/lib/firebase";

interface AdminUser {
  email: string;
  mode: "firebase" | "local-preview";
}

interface AdminAuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  firebaseInfo: ReturnType<typeof getFirebaseProjectInfo>;
  signIn: (email: string, password: string) => Promise<void>;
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
      return "Email/Password sign-in is disabled in your Firebase Console. Enable it under Authentication → Sign-in method.";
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
  const firebaseInfo = getFirebaseProjectInfo();

  useEffect(() => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (!auth) {
        return;
      }
      const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser?.email) {
          setUser({ email: fbUser.email, mode: "firebase" });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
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
      try {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        setUser({
          email: credential.user.email ?? email.trim(),
          mode: "firebase",
        });
        return;
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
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
      value={{ user, loading, firebaseInfo, signIn, signOutAdmin }}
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
