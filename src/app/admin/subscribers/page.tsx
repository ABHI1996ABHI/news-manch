"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { DownloadIcon, TrashIcon } from "@/components/admin/icons";
import {
  Notice,
  PageHeader,
  btnDanger,
  btnSecondary,
  card,
  inputBase,
} from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

interface Subscriber {
  email: string;
  createdAt: string;
  source: string;
}

/** Quotes a CSV cell and neutralises spreadsheet formulas. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(rows: Subscriber[]) {
  const lines = [
    ["email", "subscribed_at", "source"].join(","),
    ...rows.map((s) => [s.email, s.createdAt, s.source].map(csvCell).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);

  const load = useCallback(async () => {
    try {
      const { subscribers } = await adminApi<{ subscribers: Subscriber[] }>("/api/admin/subscribers");
      setSubscribers(subscribers);
      setLoadedAt(Date.now());
    } catch (err) {
      setSubscribers([]);
      setError(err instanceof Error ? err.message : "Couldn't load subscribers.");
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: the setState calls happen after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (subscribers ?? []).filter((s) => !q || s.email.includes(q));
  }, [subscribers, query]);

  const thisWeek = useMemo(() => {
    const since = loadedAt - 7 * 24 * 3600 * 1000;
    return (subscribers ?? []).filter((s) => Date.parse(s.createdAt) >= since).length;
  }, [subscribers, loadedAt]);

  const remove = async (email: string) => {
    setConfirm(null);
    setError(null);
    try {
      await adminApi(`/api/admin/subscribers/${encodeURIComponent(email)}`, { method: "DELETE" });
      setSubscribers((prev) => prev?.filter((s) => s.email !== email) ?? null);
      setNotice(`${email} was removed from the list.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove this subscriber.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscribers"
        description="Readers who signed up for the newsletter on the website."
        actions={
          <button
            type="button"
            disabled={!filtered.length}
            onClick={() => downloadCsv(filtered)}
            className={btnSecondary}
          >
            <DownloadIcon className="h-4 w-4" />
            Export CSV
          </button>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}

      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <div className={`${card} p-4`}>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Total</p>
          <p className="mt-1 font-editorial text-3xl font-bold text-ink-900">{subscribers?.length ?? "…"}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Last 7 days</p>
          <p className="mt-1 font-editorial text-3xl font-bold text-ink-900">{subscribers ? thisWeek : "…"}</p>
        </div>
      </div>

      <section className={`${card} overflow-hidden`}>
        <div className="border-b border-stone-200 p-4">
          <label htmlFor="sub-search" className="sr-only">
            Search subscribers
          </label>
          <input
            id="sub-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email…"
            className={`${inputBase} sm:max-w-xs`}
          />
        </div>

        {subscribers === null ? (
          <LogoLoader className="p-6" size="sm" label="Loading subscribers…" />
        ) : filtered.length === 0 ? (
          <p className="p-6 text-sm text-stone-500">
            {subscribers.length === 0
              ? "No subscribers yet. Readers sign up with the box at the bottom of every page."
              : "No subscribers match this search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-4 py-3">Signed up</th>
                  <th scope="col" className="px-4 py-3">Where</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((s) => (
                  <tr key={s.email}>
                    <td className="px-4 py-3 font-medium text-stone-900">{s.email}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-stone-600">
                      {new Date(s.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 capitalize text-stone-600">{s.source}</td>
                    <td className="px-4 py-3 text-right">
                      {confirm === s.email ? (
                        <span className="inline-flex items-center gap-2">
                          <button type="button" onClick={() => remove(s.email)} className={btnDanger}>
                            Remove
                          </button>
                          <button type="button" onClick={() => setConfirm(null)} className={btnSecondary}>
                            Keep
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirm(s.email)}
                          aria-label={`Remove ${s.email}`}
                          className="rounded-md p-2 text-stone-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-stone-500">
        Sending the newsletter isn&apos;t set up yet. Export the list to use it with an email
        service. Only owners and editors can see this page.
      </p>
    </div>
  );
}
