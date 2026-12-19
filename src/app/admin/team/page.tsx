"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import { adminApi } from "@/lib/admin-api";
import { TEAM_ROLES, roleLabel, type TeamMember, type TeamRole } from "@/lib/team";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { PlusIcon, TrashIcon } from "@/components/admin/icons";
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
import { LogoLoader } from "@/components/LogoLoader";

type Confirm = { kind: "remove" | "reset"; email: string } | null;

function securityStatus(m: TeamMember): { label: string; className: string } {
  if (!m.hasSignedIn) return { label: "Invited · hasn't signed in yet", className: "bg-stone-100 text-stone-700" };
  const parts = [
    m.authenticatorApp ? "Authenticator app" : null,
    m.passkeys ? `${m.passkeys} passkey${m.passkeys > 1 ? "s" : ""}` : null,
  ].filter(Boolean);
  if (!parts.length) return { label: "Two-step not set up", className: "bg-amber-50 text-amber-800" };
  return { label: parts.join(" · "), className: "bg-emerald-50 text-emerald-800" };
}

export default function TeamPage() {
  const { user } = useAdminAuth();
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<TeamRole>("writer");

  const load = useCallback(async () => {
    try {
      const { members } = await adminApi<{ members: TeamMember[] }>("/api/admin/team");
      setMembers(members);
    } catch (err) {
      setMembers([]);
      setError(err instanceof Error ? err.message : "Couldn't load the team.");
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    // Fetch-on-mount: the setState calls happen after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const act = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    setConfirm(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  const invite = (event: FormEvent) => {
    event.preventDefault();
    const target = email.trim().toLowerCase();
    void act(
      "invite",
      async () => {
        await adminApi("/api/admin/team", { method: "POST", body: { email: target, name, role } });
        setEmail("");
        setName("");
      },
      `${target} can now sign in as ${roleLabel(role)}. Send them the sign-in link below.`
    );
  };

  const member = (e: string) => `/api/admin/team/${encodeURIComponent(e)}`;
  const loginUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/login`;

  if (!isFirebaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeader title="Team" description="Who can sign in to the newsroom." />
        <Notice tone="info">Team management works on the staging and live sites (it needs Firebase).</Notice>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Invite people, choose what they can do, and remove access."
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1fr,22rem]">
        {/* Members */}
        <section className={`${card} overflow-hidden`} aria-labelledby="members-heading">
          <h2 id="members-heading" className="border-b border-stone-200 px-5 py-3 text-sm font-semibold text-ink-900">
            Team members {members ? `(${members.length})` : ""}
          </h2>
          {members === null ? (
            <LogoLoader className="px-5 py-6" size="sm" label="Loading the team…" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {members.map((m) => {
                const self = m.email === user?.email;
                const status = securityStatus(m);
                return (
                  <li key={m.email} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-stone-900">
                        {m.name || m.email}
                        {self && <span className="ml-2 text-xs font-normal text-stone-500">(you)</span>}
                      </p>
                      {m.name && <p className="truncate text-xs text-stone-500">{m.email}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className={`rounded-full px-2 py-0.5 font-semibold ${status.className}`}>{status.label}</span>
                        {m.lastSignInAt && (
                          <span className="text-stone-500">Last sign-in {relativeTime(Date.parse(m.lastSignInAt))}</span>
                        )}
                        {m.disabled && <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-800">Account disabled</span>}
                      </div>
                    </div>

                    {confirm?.email === m.email ? (
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-stone-700">
                          {confirm.kind === "remove"
                            ? "Remove access and sign them out?"
                            : "Clear their authenticator app and passkeys? They'll set up again at next sign-in."}
                        </span>
                        <button
                          type="button"
                          className={btnDanger}
                          onClick={() =>
                            confirm.kind === "remove"
                              ? act(`remove-${m.email}`, () => adminApi(member(m.email), { method: "DELETE" }), `${m.email} no longer has access.`)
                              : act(
                                  `reset-${m.email}`,
                                  () => adminApi(`${member(m.email)}/reset-security`, { method: "POST" }),
                                  `Sign-in reset for ${m.email}. They'll set up two-step again next time.`
                                )
                          }
                        >
                          {confirm.kind === "remove" ? "Remove" : "Reset"}
                        </button>
                        <button type="button" className={btnSecondary} onClick={() => setConfirm(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 items-center gap-2">
                        <label className="sr-only" htmlFor={`role-${m.email}`}>
                          Role for {m.email}
                        </label>
                        <select
                          id={`role-${m.email}`}
                          value={m.role}
                          disabled={self || Boolean(busy)}
                          title={self ? "Ask another owner to change your role" : undefined}
                          onChange={(e) =>
                            act(
                              `role-${m.email}`,
                              () => adminApi(member(m.email), { method: "PATCH", body: { role: e.target.value } }),
                              `${m.email} is now ${roleLabel(e.target.value as TeamRole)}.`
                            )
                          }
                          className={`${inputBase} w-auto py-1.5`}
                        >
                          {TEAM_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        {!self && m.hasSignedIn && (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => setConfirm({ kind: "reset", email: m.email })}
                            className={`${btnSecondary} px-2.5 py-1.5 text-xs`}
                          >
                            Reset sign-in
                          </button>
                        )}
                        {!self && (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => setConfirm({ kind: "remove", email: m.email })}
                            aria-label={`Remove ${m.email}`}
                            className="rounded-md p-2 text-stone-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 cursor-pointer"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Invite */}
        <div className="space-y-6">
          <form onSubmit={invite} className={`${card} space-y-4 p-5`} aria-labelledby="invite-heading">
            <h2 id="invite-heading" className="text-sm font-semibold text-ink-900">
              Add a team member
            </h2>
            <div>
              <label htmlFor="invite-email" className="block text-xs font-semibold text-stone-700">
                Google account email
              </label>
              <input
                id="invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                className={`${inputBase} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="invite-name" className="block text-xs font-semibold text-stone-700">
                Name <span className="font-normal text-stone-500">(optional)</span>
              </label>
              <input
                id="invite-name"
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                className={`${inputBase} mt-1`}
              />
            </div>
            <fieldset>
              <legend className="text-xs font-semibold text-stone-700">Role</legend>
              <div className="mt-1.5 space-y-2">
                {TEAM_ROLES.map((r) => (
                  <label
                    key={r.value}
                    className={`flex cursor-pointer gap-2.5 rounded-md border p-2.5 text-sm ${
                      role === r.value ? "border-brand-500 bg-brand-50" : "border-stone-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={role === r.value}
                      onChange={() => setRole(r.value)}
                      className="mt-0.5 accent-brand-600"
                    />
                    <span>
                      <span className="font-semibold text-stone-900">{r.label}</span>
                      <span className="block text-xs text-stone-600">{r.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" disabled={Boolean(busy)} className={`${btnPrimary} w-full`}>
              <PlusIcon className="h-4 w-4" />
              {busy === "invite" ? "Adding…" : "Add to team"}
            </button>
          </form>

          <div className={`${card} p-5 text-sm text-stone-700`}>
            <h2 className="text-sm font-semibold text-ink-900">How someone joins</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>Add their Google email here.</li>
              <li>
                Send them the sign-in link:{" "}
                <code className="break-all rounded bg-stone-100 px-1 py-0.5 text-xs">{loginUrl}</code>
              </li>
              <li>They choose &ldquo;Continue with Google&rdquo;.</li>
              <li>On first sign-in they set up a passkey or an authenticator app. Nobody gets in without it.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
