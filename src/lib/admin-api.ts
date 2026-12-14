"use client";

import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
  }
}

interface AdminApiInit {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** Don't attach the signed-in person's token (passkey sign-in). */
  anonymous?: boolean;
}

/** Calls a newsroom API route with the person's Firebase ID token. */
export async function adminApi<T>(path: string, init: AdminApiInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  // Local preview (no Firebase) authenticates with its session cookie.
  if (!init.anonymous && isFirebaseConfigured) {
    const token = await getFirebaseAuth()?.currentUser?.getIdToken();
    if (!token) throw new AdminApiError("Please sign in again.", 401);
    headers.Authorization = `Bearer ${token}`;
  }
  if (init.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(path, {
    method: init.method ?? "GET",
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!res.ok) {
    throw new AdminApiError(data.error || "Something went wrong. Please try again.", res.status, data.code);
  }
  return data as T;
}
