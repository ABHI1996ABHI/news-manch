"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  TotpMultiFactorGenerator,
  getMultiFactorResolver,
  multiFactor,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type MultiFactorError,
  type MultiFactorResolver,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  getFirebaseProjectInfo,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { adminApi } from "@/lib/admin-api";
import { normalizeRole, type AdminSessionInfo, type TeamRole } from "@/lib/team";

const NOT_AUTHORIZED_MESSAGE =
  "This account is not on the newsroom team. Ask a newsroom owner to invite your email address.";

interface TeamEntry {
  role: TeamRole;
  name: string;
}

/**
 * Any Google account can authenticate, so a sign-in only counts when
 * admins/{lowercaseEmail} exists (the rules enforce the same). A member may
 * read their own entry before two-step setup.
 */
async function readTeamEntry(user: User): Promise<TeamEntry | null> {
  const db = getFirebaseDb();
  if (!db || !user.email || !user.emailVerified) return null;
  try {
    const snap = await getDoc(doc(db, "admins", user.email.toLowerCase()));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      role: normalizeRole(data.role),
      name: typeof data.name === "string" ? data.name : "",
    };
  } catch {
    // permission-denied or network error: fail closed.
    return null;
  }
}

export interface AdminUser {
  email: string;
  name: string;
  mode: "firebase" | "local-preview";
  role: TeamRole;
  /** Signed in with a second factor (authenticator code or passkey). */
  strong: boolean;
  authenticatorApp: boolean;
  passkeys: number;
}

interface AdminAuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  firebaseInfo: ReturnType<typeof getFirebaseProjectInfo>;
  /** Set when a restored session was rejected (e.g. not on the team). */
  authError: string | null;
  /** Google sign-in succeeded and the authenticator code is needed next. */
  mfaPending: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithPasskey: () => Promise<void>;
  verifyMfaCode: (code: string) => Promise<void>;
  cancelMfa: () => void;
  /** Re-reads role and security status (after setting up 2FA). */
  refreshSession: () => Promise<AdminUser | null>;
  signOutAdmin: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function errorCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";
}

function formatFirebaseAuthError(error: unknown): string {
  switch (errorCode(error)) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is turned off for the newsroom.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This web address is not authorised for sign-in. Add it under Firebase Console → Authentication → Settings → Authorized domains.";
    case "auth/invalid-verification-code":
      return "That code didn't match. Check your authenticator app and try again.";
    case "auth/code-expired":
    case "auth/missing-multi-factor-session":
    case "auth/invalid-multi-factor-session":
      return "That sign-in took too long. Please start again.";
    default:
      return error instanceof Error ? error.message : "Unable to sign in. Please try again.";
  }
}

/** Builds the session from the person's team entry and token. */
async function buildSession(user: User, entry: TeamEntry): Promise<AdminUser> {
  const email = user.email!.toLowerCase();
  let server: AdminSessionInfo | null = null;
  try {
    // Syncs the Storage-upload claims and counts passkeys.
    server = await adminApi<AdminSessionInfo>("/api/admin/me", { method: "POST" });
    if (server.claimsUpdated) await user.getIdToken(true);
  } catch {
    // Server unavailable (e.g. local dev without credentials): fall back to
    // what the client knows. The rules still decide what is allowed.
  }
  const token = await user.getIdTokenResult();
  const strong =
    token.signInSecondFactor === "totp" ||
    (token.signInProvider === "custom" && token.claims.passkey === true);
  return {
    email,
    name: server?.name ?? entry.name,
    mode: "firebase",
    role: server?.role ?? entry.role,
    strong: server?.strong ?? strong,
    authenticatorApp:
      server?.authenticatorApp ??
      multiFactor(user).enrolledFactors.some((f) => f.factorId === "totp"),
    passkeys: server?.passkeys ?? 0,
  };
}

const PREVIEW_USER = (email: string): AdminUser => ({
  email,
  name: "",
  mode: "local-preview",
  role: "owner",
  strong: true,
  authenticatorApp: false,
  passkeys: 0,
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(() =>
    isFirebaseConfigured ? Boolean(getFirebaseAuth()) : true
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [mfaPending, setMfaPending] = useState(false);
  const resolverRef = useRef<MultiFactorResolver | null>(null);
  const firebaseInfo = getFirebaseProjectInfo();

  /** Validates a Firebase user and turns it into a newsroom session. */
  const establish = useCallback(async (auth: Auth, fbUser: User): Promise<AdminUser | null> => {
    const entry = await readTeamEntry(fbUser);
    if (!entry) {
      await signOut(auth);
      setUser(null);
      setAuthError(NOT_AUTHORIZED_MESSAGE);
      return null;
    }
    const session = await buildSession(fbUser, entry);
    setUser(session);
    setAuthError(null);
    return session;
  }, []);

  useEffect(() => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (!auth) return;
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
          if (!cancelled) await establish(auth, fbUser);
        } catch {
          if (!cancelled) {
            setUser(null);
            setAuthError("Unable to load your newsroom account. Please try again.");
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
        setUser(data.authenticated && data.email ? PREVIEW_USER(data.email) : null);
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
  }, [establish]);

  /** Runs a Firebase sign-in; a second-factor challenge moves to the code step. */
  const runFirebaseSignIn = useCallback(async (attempt: (auth: Auth) => Promise<unknown>) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error("Sign-in needs Firebase to be configured.");
    setAuthError(null);
    try {
      await attempt(auth);
    } catch (err) {
      if (errorCode(err) === "auth/multi-factor-auth-required") {
        const resolver = getMultiFactorResolver(auth, err as MultiFactorError);
        if (!resolver.hints.some((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID)) {
          throw new Error("This account uses a second step the newsroom doesn't support. Ask an owner to reset it.");
        }
        resolverRef.current = resolver;
        setMfaPending(true);
        return;
      }
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (isFirebaseConfigured) {
        await runFirebaseSignIn((auth) => signInWithEmailAndPassword(auth, email.trim(), password));
        return;
      }
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string; email?: string };
      if (!res.ok) throw new Error(data.error || "Invalid credentials.");
      setUser(PREVIEW_USER(data.email ?? email.trim()));
    },
    [runFirebaseSignIn]
  );

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    // Always show the account chooser so people can pick the right account.
    provider.setCustomParameters({ prompt: "select_account" });
    await runFirebaseSignIn((auth) => signInWithPopup(auth, provider));
  }, [runFirebaseSignIn]);

  const signInWithPasskey = useCallback(async () => {
    const { startAuthentication, browserSupportsWebAuthn } = await import("@simplewebauthn/browser");
    if (!browserSupportsWebAuthn()) {
      throw new Error("This browser doesn't support passkeys. Sign in with Google instead.");
    }
    const { options, challengeId } = await adminApi<{
      options: Parameters<typeof startAuthentication>[0]["optionsJSON"];
      challengeId: string;
    }>("/api/auth/passkey/login-options", { method: "POST", anonymous: true });

    let response;
    try {
      response = await startAuthentication({ optionsJSON: options });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      throw new Error(
        name === "NotAllowedError" || name === "AbortError"
          ? "Passkey sign-in was cancelled."
          : "Your device couldn't use a passkey. Try again or sign in with Google."
      );
    }
    const { token } = await adminApi<{ token: string }>("/api/auth/passkey/login-verify", {
      method: "POST",
      anonymous: true,
      body: { challengeId, response },
    });
    await runFirebaseSignIn((auth) => signInWithCustomToken(auth, token));
  }, [runFirebaseSignIn]);

  const verifyMfaCode = useCallback(async (code: string) => {
    const resolver = resolverRef.current;
    if (!resolver) throw new Error("That sign-in took too long. Please start again.");
    const hint = resolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
    if (!hint) throw new Error("No authenticator app is set up for this account.");
    try {
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code.replace(/\s/g, ""));
      await resolver.resolveSignIn(assertion);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
    resolverRef.current = null;
    setMfaPending(false);
  }, []);

  const cancelMfa = useCallback(() => {
    resolverRef.current = null;
    setMfaPending(false);
  }, []);

  const refreshSession = useCallback(async () => {
    const auth = getFirebaseAuth();
    const fbUser = auth?.currentUser;
    if (!auth || !fbUser) return null;
    await fbUser.getIdToken(true);
    return establish(auth, fbUser);
  }, [establish]);

  const signOutAdmin = useCallback(async () => {
    if (isFirebaseConfigured) {
      const auth = getFirebaseAuth();
      if (auth) await signOut(auth);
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
        mfaPending,
        signIn,
        signInWithGoogle,
        signInWithPasskey,
        verifyMfaCode,
        cancelMfa,
        refreshSession,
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
