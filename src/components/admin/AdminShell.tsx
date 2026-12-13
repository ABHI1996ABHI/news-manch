"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import {
  ArticlesIcon,
  DashboardIcon,
  ExternalIcon,
  LogOutIcon,
  MenuIcon,
  PenIcon,
  UsersIcon,
} from "@/components/admin/icons";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", Icon: DashboardIcon },
  { href: "/admin/articles", label: "Articles", Icon: ArticlesIcon },
  { href: "/admin/articles/new", label: "Write a story", Icon: PenIcon },
  { href: "/admin/authors", label: "Authors", Icon: UsersIcon },
];

type Env = { label: string; className: string; hint: string };

function environmentFor(projectId: string | null | undefined, configured: boolean): Env {
  if (!configured) {
    return {
      label: "Local preview",
      className: "bg-stone-200 text-stone-800",
      hint: "Saves to a local file on this computer",
    };
  }
  if (projectId?.includes("staging")) {
    return {
      label: "Staging",
      className: "bg-amber-300 text-amber-950",
      hint: "Test site — safe to experiment",
    };
  }
  return {
    label: "Live site",
    className: "bg-brand-600 text-white",
    hint: "Changes are visible to readers",
  };
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/articles") {
    return pathname.startsWith("/admin/articles") && pathname !== "/admin/articles/new";
  }
  if (href === "/admin/authors") return pathname.startsWith("/admin/authors");
  return pathname === href;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, firebaseInfo, signOutAdmin } = useAdminAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
      <div className="min-h-screen flex items-center justify-center bg-stone-100 text-sm text-stone-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-600 border-t-transparent motion-reduce:animate-none" />
          Loading newsroom…
        </span>
      </div>
    );
  }

  const env = environmentFor(firebaseInfo.projectId, firebaseInfo.isConfigured);

  const handleSignOut = async () => {
    await signOutAdmin();
    router.replace("/admin/login");
  };

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-1 p-3">
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileNavOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
              active
                ? "bg-brand-600 text-white"
                : "text-stone-300 hover:bg-ink-800 hover:text-white"
            }`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 lg:flex">
      {/* Sidebar (desktop) / drawer (mobile) */}
      <aside
        className={`${
          mobileNavOpen ? "flex" : "hidden"
        } fixed inset-y-0 left-0 z-40 w-64 flex-col justify-between bg-ink-900 text-stone-200 lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <div>
          <div className="border-b border-ink-700 p-4">
            <Link
              href="/admin"
              className="block rounded-md bg-white px-3 py-2"
              aria-label={`${siteConfig.name} admin home`}
            >
              <Image
                src="/brand/the-unfiltered-manch-logo.webp"
                alt={siteConfig.name}
                width={811}
                height={250}
                priority
                className="h-10 w-auto"
              />
            </Link>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
              Newsroom
            </p>
          </div>
          {nav}
        </div>

        <div className="space-y-3 border-t border-ink-700 p-4 text-xs">
          <div className="rounded-md bg-ink-800 p-3">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${env.className}`}
            >
              {env.label}
            </span>
            <p className="mt-1.5 text-[11px] text-stone-400">{env.hint}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-stone-400" title={user.email}>
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-ink-600 px-2.5 py-1.5 text-[11px] font-semibold text-stone-200 transition-colors hover:bg-ink-800 hover:text-white cursor-pointer"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
              className="rounded-md border border-stone-300 p-2 text-stone-700 hover:bg-stone-100 lg:hidden cursor-pointer"
            >
              <MenuIcon />
            </button>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${env.className}`}
            >
              {env.label}
            </span>
            <span className="hidden text-xs text-stone-500 sm:inline">{env.hint}</span>
          </div>

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-900 hover:text-stone-950"
          >
            View site
            <ExternalIcon className="h-3.5 w-3.5" />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
