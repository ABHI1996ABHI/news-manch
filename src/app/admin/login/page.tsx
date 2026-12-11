"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading, firebaseInfo, signIn } = useAdminAuth();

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

  const fillPreviewDefaults = () => {
    setEmail("admin@chronicle.local");
    setPassword("admin123");
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-stone-950 px-4 py-12 text-stone-100">
      <div className="mx-auto w-full max-w-md">
        {/* Masthead Brand */}
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
            Newsroom Studio
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-white">
            {siteConfig.name}
          </h1>
          <p className="mt-1.5 text-sm text-stone-400">
            Editorial CMS &amp; Publishing Console
          </p>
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
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xs border border-red-800 bg-red-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-red-200">
                {error}
              </div>
            )}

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
                className="mt-1.5 w-full rounded-xs border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-white placeholder-stone-500 focus:border-red-500 focus:outline-none"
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
                className="mt-1.5 w-full rounded-xs border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-white placeholder-stone-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xs bg-red-700 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-600 disabled:opacity-50 transition-colors cursor-pointer"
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
