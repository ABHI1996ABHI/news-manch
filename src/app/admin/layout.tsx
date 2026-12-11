import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminAuthProvider } from "@/components/admin/AdminAuthContext";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Newsroom CMS",
  description: "Editorial content management dashboard",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-600 text-sm">
          Loading Newsroom Studio...
        </div>
      }
    >
      <AdminAuthProvider>
        <AdminShell>{children}</AdminShell>
      </AdminAuthProvider>
    </Suspense>
  );
}
