"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  TotpMultiFactorGenerator,
  multiFactor,
  type TotpSecret,
} from "firebase/auth";
import { siteConfig } from "@/config/site";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { AdminApiError, adminApi } from "@/lib/admin-api";
import type { PasskeySummary } from "@/lib/team";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { KeyIcon, PlusIcon, ShieldIcon, SmartphoneIcon, TrashIcon } from "@/components/admin/icons";
import {
  Notice,
  PageHeader,
  btnDanger,
  btnPrimary,
  btnSecondary,
  card,
  inputBase,
  relativeTime,
} from "@/components/admin/ui";

function firebaseCode(err: unknown): string {
  return typeof err === "object" && err && "code" in err ? String((err as { code: unknown }).code) : "";
}

function friendlyError(err: unknown, fallback: string): string {
  switch (firebaseCode(err)) {
    case "auth/requires-recent-login":
    case "auth/user-token-expired":
      return "For your security, sign out and sign in again, then try this straight away.";
    case "auth/invalid-verification-code":
      return "That code didn't match. Check the time on your phone is set automatically and try the newest code.";
    case "auth/maximum-second-factor-count-exceeded":
      return "This account already has the maximum number of authenticator apps.";
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

/** A sensible default name for a new passkey, e.g. "Mac" or "iPhone". */
function guessDeviceName(): string {
  if (typeof navigator === "undefined") return "Passkey";
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android phone";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows PC";
  return "Passkey";
}

function hasAuthenticatorApp(): boolean {
  const u = getFirebaseAuth()?.currentUser;
  return Boolean(u && multiFactor(u).enrolledFactors.some((f) => f.factorId === "totp"));
}

export default function SecurityPage() {
  const router = useRouter();
  const { user, refreshSession, signInWithPasskey, signOutAdmin } = useAdminAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Authenticator app
  const [totpOn, setTotpOn] = useState(hasAuthenticatorApp);
  const [secret, setSecret] = useState<TotpSecret | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [needsReSignIn, setNeedsReSignIn] = useState(false);

  // Passkeys
  const [passkeys, setPasskeys] = useState<PasskeySummary[] | null>(null);
  const [newName, setNewName] = useState(guessDeviceName);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const setupMode = Boolean(user && !user.strong);

  const loadPasskeys = useCallback(async () => {
    try {
      const { passkeys } = await adminApi<{ passkeys: PasskeySummary[] }>("/api/auth/passkeys");
      setPasskeys(passkeys);
    } catch (err) {
      setPasskeys([]);
      setError(friendlyError(err, "Couldn't load your passkeys."));
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    // Fetch-on-mount: the setState calls happen after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPasskeys();
  }, [loadPasskeys]);

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  };

  /** After adding a factor during setup, upgrade or restart the session. */
  const finishSetup = async () => {
    const session = await refreshSession();
    if (session?.strong) {
      setNotice("You're all set. Two-step sign-in is on.");
      router.replace("/admin");
    } else {
      setNeedsReSignIn(true);
    }
  };

  // ---- Authenticator app -------------------------------------------------

  const startTotp = () =>
    run("totp-start", async () => {
      const u = getFirebaseAuth()?.currentUser;
      if (!u?.email) return;
      try {
        const session = await multiFactor(u).getSession();
        const s = await TotpMultiFactorGenerator.generateSecret(session);
        const QRCode = (await import("qrcode")).default;
        const url = s.generateQrCodeUrl(u.email, siteConfig.name);
        setQr(await QRCode.toDataURL(url, { margin: 1, width: 220 }));
        setSecret(s);
        setCode("");
      } catch (err) {
        setError(friendlyError(err, "Couldn't start the authenticator setup."));
      }
    });

  const confirmTotp = (event: FormEvent) => {
    event.preventDefault();
    void run("totp-confirm", async () => {
      const u = getFirebaseAuth()?.currentUser;
      if (!u || !secret) return;
      try {
        const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, code.replace(/\s/g, ""));
        await multiFactor(u).enroll(assertion, "Authenticator app");
      } catch (err) {
        setError(friendlyError(err, "Couldn't turn on the authenticator app."));
        return;
      }
      setSecret(null);
      setQr(null);
      setTotpOn(true);
      setNotice("Authenticator app is on. From now on Google sign-in asks for your 6-digit code.");
      if (setupMode) await finishSetup();
    });
  };

  const removeTotp = () =>
    run("totp-remove", async () => {
      const u = getFirebaseAuth()?.currentUser;
      const factor = u && multiFactor(u).enrolledFactors.find((f) => f.factorId === "totp");
      if (!u || !factor) return;
      try {
        await multiFactor(u).unenroll(factor);
      } catch (err) {
        if (firebaseCode(err) !== "auth/user-token-expired") {
          setError(friendlyError(err, "Couldn't remove the authenticator app."));
          return;
        }
      }
      // Firebase ends the session after removing a second factor.
      await signOutAdmin();
      router.replace("/admin/login");
    });

  // ---- Passkeys -----------------------------------------------------------

  const addPasskey = () =>
    run("passkey-add", async () => {
      const { startRegistration, browserSupportsWebAuthn } = await import("@simplewebauthn/browser");
      if (!browserSupportsWebAuthn()) {
        setError("This browser doesn't support passkeys. Try Chrome, Safari or Edge, or use an authenticator app.");
        return;
      }
      try {
        const { options, challengeId } = await adminApi<{
          options: Parameters<typeof startRegistration>[0]["optionsJSON"];
          challengeId: string;
        }>("/api/auth/passkey/register-options", { method: "POST" });

        let response;
        try {
          response = await startRegistration({ optionsJSON: options });
        } catch (err) {
          const name = err instanceof Error ? err.name : "";
          setError(
            name === "InvalidStateError"
              ? "This device already has a passkey for your account."
              : name === "NotAllowedError" || name === "AbortError"
                ? "Passkey setup was cancelled."
                : "Your device couldn't create a passkey."
          );
          return;
        }
        await adminApi("/api/auth/passkey/register-verify", {
          method: "POST",
          body: { challengeId, response, name: newName },
        });
      } catch (err) {
        if (err instanceof AdminApiError && err.code === "recent-login-required") setNeedsReSignIn(true);
        setError(friendlyError(err, "Couldn't add the passkey."));
        return;
      }
      await loadPasskeys();
      setNotice("Passkey added. You can now sign in with it on this device.");
      if (setupMode) {
        // Sign in with the new passkey to switch to a two-step session.
        setNotice("Passkey added. Use it once more to finish signing in.");
        try {
          await signInWithPasskey();
          await finishSetup();
        } catch (err) {
          setError(friendlyError(err, "Couldn't sign in with the new passkey."));
        }
      }
    });

  const removePasskey = (id: string) =>
    run(`passkey-remove-${id}`, async () => {
      setConfirmRemove(null);
      try {
        await adminApi(`/api/auth/passkeys/${encodeURIComponent(id)}`, { method: "DELETE" });
        setPasskeys((prev) => prev?.filter((p) => p.id !== id) ?? null);
        setNotice("Passkey removed.");
      } catch (err) {
        setError(friendlyError(err, "Couldn't remove the passkey."));
      }
    });

  const reSignIn = async () => {
    await signOutAdmin();
    router.replace("/admin/login");
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeader title="Security" description="Two-step sign-in and passkeys." />
        <Notice tone="info">
          Security settings work on the staging and live sites (they need Firebase). Local
          preview uses the preview login only.
        </Notice>
      </div>
    );
  }

  const factorCount = (totpOn ? 1 : 0) + (passkeys?.length ?? 0);
  const removeWouldLockOut = factorCount <= 1;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Security"
        description="Protect your newsroom account with a second step at sign-in."
      />

      {setupMode && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldIcon className="mt-0.5 h-6 w-6 shrink-0 text-brand-700" />
            <div>
              <h2 className="text-base font-semibold text-ink-900">One more step before you start</h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-700">
                Every newsroom account needs two-step sign-in, so a stolen password alone
                can&apos;t get in. Choose <strong>one</strong> below. You can add the other later.
              </p>
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-stone-700">
                <li><strong>Passkey</strong>: quickest. Face ID, fingerprint or your device PIN.</li>
                <li><strong>Authenticator app</strong>: a 6-digit code from your phone after Google sign-in.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}

      {needsReSignIn && (
        <div className={`${card} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`}>
          <p className="text-sm text-stone-700">
            Almost done. Sign in again to finish{totpOn ? " (Google, then your 6-digit code)" : ""}.
          </p>
          <button type="button" onClick={reSignIn} className={btnPrimary}>
            Sign in again
          </button>
        </div>
      )}

      {/* Passkeys */}
      <section className={`${card} p-5`} aria-labelledby="passkeys-heading">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <KeyIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-900" />
            <div>
              <h2 id="passkeys-heading" className="text-base font-semibold text-ink-900">
                Passkeys
              </h2>
              <p className="mt-0.5 text-sm text-stone-600">
                Sign in with Face ID, a fingerprint or your device PIN. No password or code needed.
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              passkeys?.length ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"
            }`}
          >
            {passkeys === null ? "…" : passkeys.length ? `${passkeys.length} on` : "Off"}
          </span>
        </div>

        {passkeys && passkeys.length > 0 && (
          <ul className="mt-4 divide-y divide-stone-100 rounded-md border border-stone-200">
            {passkeys.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-stone-900">{p.name}</p>
                  <p className="text-xs text-stone-500">
                    Added {p.createdAt ? relativeTime(Date.parse(p.createdAt)) : "—"}
                    {" · "}
                    {p.lastUsedAt ? `last used ${relativeTime(Date.parse(p.lastUsedAt))}` : "not used yet"}
                    {p.backedUp ? " · synced to your account" : ""}
                  </p>
                </div>
                {confirmRemove === p.id ? (
                  <span className="flex items-center gap-2">
                    <button type="button" onClick={() => removePasskey(p.id)} className={btnDanger}>
                      Remove
                    </button>
                    <button type="button" onClick={() => setConfirmRemove(null)} className={btnSecondary}>
                      Keep
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={setupMode || Boolean(busy)}
                    onClick={() => setConfirmRemove(p.id)}
                    aria-label={`Remove passkey ${p.name}`}
                    title={removeWouldLockOut ? "This is your only second step; you'll need to set one up again" : "Remove"}
                    className="rounded-md p-2 text-stone-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 cursor-pointer"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="passkey-name" className="block text-xs font-semibold text-stone-700">
              Name this device
            </label>
            <input
              id="passkey-name"
              value={newName}
              maxLength={60}
              onChange={(e) => setNewName(e.target.value)}
              className={`${inputBase} mt-1`}
            />
          </div>
          <button type="button" onClick={addPasskey} disabled={Boolean(busy)} className={btnPrimary}>
            <PlusIcon className="h-4 w-4" />
            {busy === "passkey-add" ? "Waiting for your device…" : "Add a passkey"}
          </button>
        </div>
      </section>

      {/* Authenticator app */}
      <section className={`${card} p-5`} aria-labelledby="totp-heading">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <SmartphoneIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-900" />
            <div>
              <h2 id="totp-heading" className="text-base font-semibold text-ink-900">
                Authenticator app
              </h2>
              <p className="mt-0.5 text-sm text-stone-600">
                After Google sign-in, enter a 6-digit code from Google Authenticator,
                Microsoft Authenticator, 1Password or similar.
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              totpOn ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"
            }`}
          >
            {totpOn ? "On" : "Off"}
          </span>
        </div>

        {!totpOn && !secret && (
          <button
            type="button"
            onClick={startTotp}
            disabled={Boolean(busy)}
            className={`${btnSecondary} mt-4`}
          >
            {busy === "totp-start" ? "Preparing…" : "Set up authenticator app"}
          </button>
        )}

        {!totpOn && secret && qr && (
          <form onSubmit={confirmTotp} className="mt-4 grid gap-5 sm:grid-cols-[auto,1fr]">
            {/* QR codes are data URLs generated in the browser. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr}
              alt="QR code to scan with your authenticator app"
              width={180}
              height={180}
              className="h-45 w-45 rounded-md border border-stone-200"
            />
            <div className="space-y-3 text-sm text-stone-700">
              <ol className="list-decimal space-y-1 pl-5">
                <li>Open your authenticator app and add an account.</li>
                <li>Scan this QR code.</li>
                <li>Type the 6-digit code it shows.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
              >
                {showKey ? "Hide setup key" : "Can't scan? Show the setup key"}
              </button>
              {showKey && (
                <p className="break-all rounded-md bg-stone-100 px-3 py-2 font-mono text-xs text-stone-900">
                  {secret.secretKey}
                </p>
              )}
              <div>
                <label htmlFor="totp-code" className="block text-xs font-semibold text-stone-700">
                  6-digit code
                </label>
                <input
                  id="totp-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]{6,7}"
                  maxLength={7}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className={`${inputBase} mt-1 max-w-40 text-center font-mono text-lg tracking-[0.3em]`}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={Boolean(busy)} className={btnPrimary}>
                  {busy === "totp-confirm" ? "Checking…" : "Turn on"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSecret(null);
                    setQr(null);
                  }}
                  className={btnSecondary}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {totpOn && (
          <div className="mt-4">
            {confirmRemove === "totp" ? (
              <div className="flex flex-wrap items-center gap-2 text-sm text-stone-700">
                <span>
                  Remove the authenticator app? You&apos;ll be signed out
                  {removeWouldLockOut ? " and asked to set up a second step again" : ""}.
                </span>
                <button type="button" onClick={removeTotp} className={btnDanger}>
                  Remove
                </button>
                <button type="button" onClick={() => setConfirmRemove(null)} className={btnSecondary}>
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={setupMode || Boolean(busy)}
                onClick={() => setConfirmRemove("totp")}
                className={btnSecondary}
              >
                Remove authenticator app
              </button>
            )}
          </div>
        )}
      </section>

      <p className="text-xs leading-relaxed text-stone-500">
        Lost your phone or laptop? Sign in with your other method, or ask a newsroom
        owner to reset your sign-in from the Team page.
      </p>
    </div>
  );
}
