"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading, firebaseInfo, authError, signIn, signInWithGoogle } =
    useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/admin");
    }
  }, [loading, user, router]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const shownError = error ?? authError;

  const fillPreviewDefaults = () => {
    setEmail("admin@chronicle.local");
    setPassword("admin123");
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-ink-950 px-4 py-12 text-stone-100">
      <div className="mx-auto w-full max-w-md">
        {/* Masthead Brand */}
        <div className="text-center">
          <div className="mx-auto inline-block rounded-lg bg-white px-5 py-3">
            <Image
              src="/brand/the-unfiltered-manch-logo.webp"
              alt={siteConfig.name}
              width={811}
              height={250}
              priority
              className="h-14 w-auto"
            />
          </div>
          <h1 className="mt-4 text-sm font-semibold uppercase tracking-[0.2em] text-brand-400">
            Newsroom sign-in
          </h1>
        </div>

        {/* Backend Connection Status Pill */}
        <div className="mt-6 flex justify-center">
          {firebaseInfo.isConfigured ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-800 bg-emerald-950/70 px-3.5 py-1 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Firebase Auth Connected ({firebaseInfo.projectId})
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-800 bg-amber-950/70 px-3.5 py-1 text-xs font-medium text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Local Preview Mode (Add .env.local keys for Firebase)
            </span>
          )}
        </div>

        {/* Login Card */}
        <div className="mt-6 rounded-sm border border-stone-800 bg-stone-900 p-7 shadow-2xl">
          {shownError && (
            <div
              role="alert"
              className="mb-5 rounded-xs border border-red-800 bg-red-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
            >
              {shownError}
            </div>
          )}

          {firebaseInfo.isConfigured && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-3 rounded-xs border border-stone-600 bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 hover:bg-stone-200 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                Continue with Google
              </button>
              <p className="mt-2 text-center text-[11px] text-stone-500">
                Use your Google account&apos;s passkey, password or phone prompt.
              </p>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-stone-500">
                <span className="h-px flex-1 bg-stone-800" />
                or use email
                <span className="h-px flex-1 bg-stone-800" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-300"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  firebaseInfo.isConfigured
                    ? "editor@yourdomain.com"
                    : "admin@chronicle.local"
                }
                className="mt-1.5 w-full rounded-xs border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-white placeholder-stone-500 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-300"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xs border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-white placeholder-stone-500 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xs bg-brand-600 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-brand-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? "Signing In..." : "Sign In to Newsroom"}
            </button>
          </form>

          {!firebaseInfo.isConfigured && (
            <div className="mt-5 border-t border-stone-800 pt-4">
              <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                <span>
                  Preview login:{" "}
                  <code className="text-stone-200">admin@chronicle.local</code>{" "}
                  / <code className="text-stone-200">admin123</code>
                </span>
                <button
                  type="button"
                  onClick={fillPreviewDefaults}
                  className="shrink-0 rounded border border-stone-700 px-2 py-1 text-[11px] font-semibold text-stone-200 hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-stone-400 hover:text-white transition-colors"
          >
            ← Back to Public Newspaper
          </Link>
        </div>
      </div>
    </div>
  );
}
