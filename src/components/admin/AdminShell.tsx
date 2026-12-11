"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/articles", label: "Articles Manager" },
  { href: "/admin/articles/new", label: "+ Write New Story" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, firebaseInfo, signOutAdmin } = useAdminAuth();

  const isLoginRoute = pathname === "/admin/login";

  useEffect(() => {
    if (!isLoginRoute && !loading && !user) {
      router.replace("/admin/login");
    }
  }, [isLoginRoute, loading, user, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-600 text-sm">
        Loading Newsroom Studio...
      </div>
    );
  }

  const handleSignOut = async () => {
    await signOutAdmin();
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-stone-100 text-stone-900">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-stone-950 text-stone-200 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-stone-800">
        <div>
          <div className="px-6 py-5 border-b border-stone-800 flex items-center justify-between lg:block">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-500">
                Newsroom CMS
              </p>
              <Link
                href="/admin"
                className="mt-1 block font-editorial text-xl font-bold text-white"
              >
                {siteConfig.shortName} Studio
              </Link>
            </div>

            <Link
              href="/"
              target="_blank"
              className="lg:hidden rounded border border-stone-700 px-2.5 py-1 text-xs text-stone-300 hover:bg-stone-800"
            >
              Live Site ↗
            </Link>
          </div>

          <nav aria-label="CMS navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    (item.href === "/admin/articles" &&
                      pathname.startsWith("/admin/articles") &&
                      pathname !== "/admin/articles/new");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-xs px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-red-700 text-white"
                      : "text-stone-300 hover:bg-stone-900 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Firebase Status + Account */}
        <div className="hidden lg:block border-t border-stone-800 p-4 space-y-3 text-xs">
          <div className="rounded-xs border border-stone-800 bg-stone-900 p-3">
            <div className="flex items-center gap-2 font-semibold">
              <span
                className={`h-2 w-2 rounded-full ${
                  firebaseInfo.isConfigured ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span className="text-stone-200">
                {firebaseInfo.isConfigured
                  ? "Cloud Firestore"
                  : "Local Preview DB"}
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-stone-400">
              {firebaseInfo.isConfigured
                ? `Project: ${firebaseInfo.projectId}`
                : "Add .env.local keys for Firebase"}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="truncate text-stone-400" title={user.email}>
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="shrink-0 rounded border border-stone-700 px-2.5 py-1 text-[11px] font-semibold text-stone-300 hover:bg-stone-800 hover:text-white transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Studio Bar */}
        <header className="bg-white border-b border-stone-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-stone-500">
            <span className="font-semibold text-stone-800">
              {siteConfig.name}
            </span>
            <span>•</span>
            <span>
              {firebaseInfo.isConfigured
                ? `Firebase (${firebaseInfo.projectId})`
                : "Local Preview Mode"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xs border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-900 hover:text-stone-950 transition-colors"
            >
              View Live Newspaper ↗
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="lg:hidden rounded-xs border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Firebase Setup Helper Banner when .env.local isn't populated yet */}
        {!firebaseInfo.isConfigured && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Firebase keys not detected in .env.local:</strong> Edits
              currently save to your local preview store and update the live
              site immediately. Copy <code className="font-mono">.env.example</code>{" "}
              to <code className="font-mono">.env.local</code> with your{" "}
              <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> keys to
              switch automatically to Firebase Auth &amp; Cloud Firestore.
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
