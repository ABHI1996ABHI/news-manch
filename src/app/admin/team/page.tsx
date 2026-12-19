"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isFirebaseConfigured } from "@/lib/firebase";
import { adminApi } from "@/lib/admin-api";
import { TEAM_ROLES, roleLabel, type TeamMember, type TeamRole } from "@/lib/team";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  KeyIcon,
  MoreIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  XIcon,
} from "@/components/admin/icons";
import { Notice, PageHeader, btnDanger, btnPrimary, btnSecondary, card, inputBase, relativeTime } from "@/components/admin/ui";
import { LogoLoader } from "@/components/LogoLoader";

type Confirm = { kind: "remove" | "reset"; member: TeamMember } | null;
type Filter = "all" | TeamRole | "pending";

/** What each role can do (keep in sync with firestore.rules and the API). */
const PERMISSIONS: { label: string; roles: TeamRole[] }[] = [
  { label: "Write and edit drafts", roles: ["owner", "editor", "writer"] },
  { label: "Publish, schedule and delete stories", roles: ["owner", "editor"] },
  { label: "Manage author profiles", roles: ["owner", "editor"] },
  { label: "Arrange the website menu", roles: ["owner", "editor"] },
  { label: "See newsletter subscribers", roles: ["owner", "editor"] },
  { label: "Add and remove team members", roles: ["owner"] },
];

const ROLE_CHIP: Record<TeamRole, string> = {
  owner: "bg-ink-900 text-white",
  editor: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  writer: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-200",
};

const AVATAR_TONES = [
  "bg-rose-100 text-rose-800",
  "bg-amber-100 text-amber-800",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-stone-200 text-stone-800",
];

function initials(m: TeamMember): string {
  const source = m.name.trim() || m.email.split("@")[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase();
}

function avatarTone(email: string): string {
  let h = 0;
  for (const ch of email) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

/** Display name: their saved name, tidied if it was typed in capitals. */
function displayName(m: TeamMember): string {
  const n = m.name.trim();
  if (!n) return m.email.split("@")[0];
  return n === n.toUpperCase() ? n.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : n;
}

type Security = { label: string; detail?: string; tone: string; Icon: typeof ShieldIcon };

function security(m: TeamMember): Security {
  if (m.disabled) return { label: "Account disabled", tone: "bg-red-50 text-red-800 ring-red-200", Icon: AlertIcon };
  if (!m.hasSignedIn) return { label: "Invite pending", detail: "Hasn't signed in yet", tone: "bg-stone-100 text-stone-700 ring-stone-200", Icon: ClockIcon };
  const methods = [
    m.authenticatorApp ? "Authenticator app" : null,
    m.passkeys ? `${m.passkeys} passkey${m.passkeys > 1 ? "s" : ""}` : null,
  ].filter(Boolean);
  if (!methods.length) return { label: "Two-step not set up", detail: "Locked until they set it up", tone: "bg-amber-50 text-amber-800 ring-amber-200", Icon: AlertIcon };
  return { label: "Two-step on", detail: methods.join(" · "), tone: "bg-emerald-50 text-emerald-800 ring-emerald-200", Icon: ShieldIcon };
}

/** Native <dialog> as a modal: focus trap, Escape and backdrop for free. */
function Modal({ open, onClose, labelledBy, children }: { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal() focuses the first button (Close); prefer the marked field.
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-stone-200 bg-white p-0 shadow-2xl backdrop:bg-ink-900/50 backdrop:backdrop-blur-[2px]"
    >
      {open && children}
    </dialog>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: the text is visible to copy by hand */
        }
      }}
      className={`${btnSecondary} px-2.5 py-1.5 text-xs`}
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <CopyIcon className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

type MenuItem = { label: string; danger?: boolean; Icon: typeof ShieldIcon; onSelect: () => void };

/** "⋯" menu for a member's less common actions. */
function RowMenu({ items, label }: { items: MenuItem[]; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
      >
        <MoreIcon className="h-5 w-5" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-lg border border-stone-200 bg-white py-1 shadow-lg">
          {items.map(({ label: itemLabel, danger, Icon, onSelect }) => (
            <button
              key={itemLabel}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
              className={`flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-sm ${
                danger ? "text-red-700 hover:bg-red-50" : "text-stone-700 hover:bg-stone-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeamPage() {
  const { user } = useAdminAuth();
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<TeamRole>("writer");
  const [inviteError, setInviteError] = useState<string | null>(null);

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

  const loginUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/login`;
  const memberUrl = (e: string) => `/api/admin/team/${encodeURIComponent(e)}`;

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    const target = email.trim().toLowerCase();
    setBusy("invite");
    setInviteError(null);
    try {
      await adminApi("/api/admin/team", { method: "POST", body: { email: target, name, role } });
      setEmail("");
      setName("");
      setRole("writer");
      setInviteOpen(false);
      setError(null);
      setNotice(`${target} can now sign in as ${roleLabel(role)}. Send them the sign-in link.`);
      await load();
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Couldn't add this person.");
    } finally {
      setBusy(null);
    }
  };

  const counts = useMemo(() => {
    const list = members ?? [];
    const signedIn = list.filter((m) => m.hasSignedIn);
    return {
      all: list.length,
      owner: list.filter((m) => m.role === "owner").length,
      editor: list.filter((m) => m.role === "editor").length,
      writer: list.filter((m) => m.role === "writer").length,
      pending: list.filter((m) => !m.hasSignedIn).length,
      signedIn: signedIn.length,
      protected: signedIn.filter((m) => m.authenticatorApp || m.passkeys > 0).length,
    };
  }, [members]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order = { owner: 0, editor: 1, writer: 2 } as const;
    return (members ?? [])
      .filter((m) => (filter === "all" ? true : filter === "pending" ? !m.hasSignedIn : m.role === filter))
      .filter((m) => !q || m.email.includes(q) || m.name.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(b.email === user?.email) - Number(a.email === user?.email) ||
          order[a.role] - order[b.role] ||
          displayName(a).localeCompare(displayName(b))
      );
  }, [members, query, filter, user?.email]);

  if (!isFirebaseConfigured) {
    return (
      <div className="space-y-6">
        <PageHeader title="Team" description="Who can sign in to the newsroom." />
        <Notice tone="info">Team management works on the staging and live sites (it needs Firebase).</Notice>
      </div>
    );
  }

  const FILTERS: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "owner", label: "Owners", count: counts.owner },
    { key: "editor", label: "Editors", count: counts.editor },
    { key: "writer", label: "Writers", count: counts.writer },
    { key: "pending", label: "Pending", count: counts.pending },
  ];

  const JOIN_STEPS: ReactNode[] = [
    <>
      Invite their Google email with <strong>Invite member</strong>.
    </>,
    <>
      Send them the sign-in link.
      <span className="mt-1.5 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded bg-stone-100 px-1.5 py-1 text-[11px]">{loginUrl}</code>
        <CopyButton text={loginUrl} label="Copy" />
      </span>
    </>,
    <>They choose &ldquo;Continue with Google&rdquo;.</>,
    <>On first sign-in they set up a passkey or an authenticator app. Nobody gets in without it.</>,
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Invite people, choose what they can do, and remove access."
        actions={
          <button type="button" onClick={() => setInviteOpen(true)} className={btnPrimary}>
            <PlusIcon className="h-4 w-4" />
            Invite member
          </button>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}
      {notice && !error && <Notice tone="success">{notice}</Notice>}

      {/* Summary */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={`${card} p-4`}>
          <dt className="text-xs font-medium text-stone-500">Team members</dt>
          <dd className="mt-1 font-display text-3xl font-bold text-ink-900">{members ? counts.all : "–"}</dd>
        </div>
        <div className={`${card} p-4`}>
          <dt className="text-xs font-medium text-stone-500">Roles</dt>
          <dd className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
            {(["owner", "editor", "writer"] as const).map((r) => (
              <span key={r} className={`rounded-full px-2 py-0.5 ${ROLE_CHIP[r]}`}>
                {counts[r]} {roleLabel(r)}
                {counts[r] === 1 ? "" : "s"}
              </span>
            ))}
          </dd>
        </div>
        <div className={`${card} p-4`}>
          <dt className="text-xs font-medium text-stone-500">Two-step sign-in</dt>
          <dd className="mt-1">
            <span className="font-display text-3xl font-bold text-ink-900">
              {counts.protected}
              <span className="text-lg text-stone-400">/{counts.signedIn}</span>
            </span>
            <span className="sr-only"> of the members who have signed in</span>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${counts.signedIn ? (counts.protected / counts.signedIn) * 100 : 0}%` }}
              />
            </div>
          </dd>
        </div>
        <div className={`${card} p-4`}>
          <dt className="text-xs font-medium text-stone-500">Pending invites</dt>
          <dd className="mt-1 font-display text-3xl font-bold text-ink-900">{members ? counts.pending : "–"}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Members */}
        <section className={`${card} min-w-0`} aria-labelledby="members-heading">
          <h2 id="members-heading" className="sr-only">
            Team members
          </h2>
          <div className="flex flex-col gap-3 border-b border-stone-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Filter by role" className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === f.key ? "bg-ink-900 text-white" : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {f.label}
                  <span className={`tabular-nums ${filter === f.key ? "text-white/70" : "text-stone-400"}`}>{f.count}</span>
                </button>
              ))}
            </div>
            <label className="relative block sm:w-56">
              <span className="sr-only">Search the team</span>
              <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or email"
                className={`${inputBase} py-1.5 pl-8`}
              />
            </label>
          </div>

          {/* Column titles (wide screens) */}
          <div
            aria-hidden="true"
            className="hidden grid-cols-[minmax(0,1fr)_8.5rem_12rem_7rem_2.25rem] gap-4 border-b border-stone-100 bg-stone-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500 md:grid"
          >
            <span>Member</span>
            <span>Role</span>
            <span>Sign-in security</span>
            <span>Last active</span>
            <span />
          </div>

          {members === null ? (
            <LogoLoader className="py-12" size="sm" label="Loading the team…" />
          ) : shown.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-stone-500">{members.length ? "No one matches." : "No team members yet."}</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {shown.map((m) => {
                const self = m.email === user?.email;
                const sec = security(m);
                const rowBusy = busy?.endsWith(m.email);
                const menu: MenuItem[] = [
                  { label: "Copy email", Icon: CopyIcon, onSelect: () => void navigator.clipboard?.writeText(m.email) },
                  ...(!self && m.hasSignedIn
                    ? [{ label: "Reset sign-in", Icon: KeyIcon, onSelect: () => setConfirm({ kind: "reset", member: m }) }]
                    : []),
                  ...(!self
                    ? [{ label: "Remove from team", Icon: TrashIcon, danger: true, onSelect: () => setConfirm({ kind: "remove", member: m }) }]
                    : []),
                ];
                return (
                  <li
                    key={m.email}
                    className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-3.5 transition-opacity md:grid-cols-[minmax(0,1fr)_8.5rem_12rem_7rem_2.25rem] ${
                      rowBusy ? "opacity-50" : ""
                    }`}
                  >
                    {/* Member */}
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${avatarTone(m.email)}`}
                      >
                        {initials(m)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                          <span className="truncate">{displayName(m)}</span>
                          {self && (
                            <span className="shrink-0 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                              You
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-stone-500">{m.email}</p>
                      </div>
                    </div>

                    {/* Actions: top-right on phones, last column on wide screens */}
                    <div className="justify-self-end md:order-last">
                      <RowMenu label={`More actions for ${displayName(m)}`} items={menu} />
                    </div>

                    {/* Role (+ security and activity on phones) */}
                    <div className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1">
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
                            () => adminApi(memberUrl(m.email), { method: "PATCH", body: { role: e.target.value } }),
                            `${displayName(m)} is now ${roleLabel(e.target.value as TeamRole)}.`
                          )
                        }
                        className={`h-8 cursor-pointer rounded-full border-0 py-0 pl-3 pr-8 text-xs font-semibold disabled:cursor-not-allowed ${ROLE_CHIP[m.role]}`}
                      >
                        {TEAM_ROLES.map((r) => (
                          <option key={r.value} value={r.value} className="bg-white text-stone-900">
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset md:hidden ${sec.tone}`}>
                        <sec.Icon className="h-3.5 w-3.5" />
                        {sec.label}
                      </span>
                      {m.lastSignInAt && (
                        <span className="text-xs text-stone-500 md:hidden">Active {relativeTime(Date.parse(m.lastSignInAt))}</span>
                      )}
                    </div>

                    {/* Security (wide screens) */}
                    <div className="hidden min-w-0 md:block">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset ${sec.tone}`}>
                        <sec.Icon className="h-3.5 w-3.5" />
                        {sec.label}
                      </span>
                      {sec.detail && <p className="mt-1 truncate text-[11px] text-stone-500">{sec.detail}</p>}
                    </div>

                    {/* Last active (wide screens) */}
                    <p className="hidden text-xs text-stone-600 md:block">
                      {m.lastSignInAt ? relativeTime(Date.parse(m.lastSignInAt)) : <span className="text-stone-400">Never</span>}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Side panel */}
        <aside className="space-y-6">
          <section className={`${card} p-5`} aria-labelledby="perm-heading">
            <h2 id="perm-heading" className="text-sm font-semibold text-ink-900">
              Roles and permissions
            </h2>
            <table className="mt-3 w-full text-xs">
              <thead>
                <tr className="text-stone-500">
                  <th scope="col" className="pb-2 text-left font-medium">
                    <span className="sr-only">Permission</span>
                  </th>
                  {TEAM_ROLES.map((r) => (
                    <th key={r.value} scope="col" className="w-12 pb-2 text-center font-semibold text-stone-700">
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {PERMISSIONS.map((p) => (
                  <tr key={p.label}>
                    <th scope="row" className="py-2 pr-2 text-left font-normal text-stone-700">
                      {p.label}
                    </th>
                    {TEAM_ROLES.map((r) => (
                      <td key={r.value} className="py-2 text-center">
                        {p.roles.includes(r.value) ? (
                          <CheckIcon className="mx-auto h-4 w-4 text-emerald-600" title="Yes" />
                        ) : (
                          <span className="text-stone-300">
                            –<span className="sr-only">No</span>
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className={`${card} p-5`} aria-labelledby="join-heading">
            <h2 id="join-heading" className="text-sm font-semibold text-ink-900">
              How someone joins
            </h2>
            <ol className="mt-3 space-y-3 text-sm text-stone-700">
              {JOIN_STEPS.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {/* Invite dialog */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} labelledBy="invite-heading">
        <form onSubmit={invite}>
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-6 py-4">
            <div>
              <h2 id="invite-heading" className="font-display text-xl font-bold text-ink-900">
                Invite a team member
              </h2>
              <p className="mt-0.5 text-sm text-stone-600">They sign in with Google, then set up two-step sign-in.</p>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              aria-label="Close"
              className="-mr-2 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-md text-stone-500 hover:bg-stone-100"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4 px-6 py-5">
            {inviteError && <Notice tone="error">{inviteError}</Notice>}
            <div>
              <label htmlFor="invite-email" className="block text-xs font-semibold text-stone-700">
                Google account email
              </label>
              <input
                id="invite-email"
                type="email"
                required
                data-autofocus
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
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {TEAM_ROLES.map((r) => (
                  <label
                    key={r.value}
                    className={`relative flex cursor-pointer flex-col rounded-lg border p-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500/40 ${
                      role === r.value ? "border-brand-500 bg-brand-50/60" : "border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={role === r.value}
                      onChange={() => setRole(r.value)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between font-semibold text-stone-900">
                      {r.label}
                      {role === r.value && <CheckIcon className="h-4 w-4 text-brand-600" />}
                    </span>
                    <span className="mt-1 text-xs leading-snug text-stone-600">{r.description}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="flex justify-end gap-2 rounded-b-xl border-t border-stone-200 bg-stone-50 px-6 py-3">
            <button type="button" onClick={() => setInviteOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="submit" disabled={busy === "invite"} className={btnPrimary}>
              <PlusIcon className="h-4 w-4" />
              {busy === "invite" ? "Adding…" : "Add to team"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm dialog */}
      <Modal open={confirm !== null} onClose={() => setConfirm(null)} labelledBy="confirm-heading">
        {confirm && (
          <div className="p-6">
            <div className="flex gap-4">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                  confirm.kind === "remove" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {confirm.kind === "remove" ? <TrashIcon className="h-5 w-5" /> : <KeyIcon className="h-5 w-5" />}
              </span>
              <div>
                <h2 id="confirm-heading" className="text-base font-semibold text-ink-900">
                  {confirm.kind === "remove"
                    ? `Remove ${displayName(confirm.member)}?`
                    : `Reset sign-in for ${displayName(confirm.member)}?`}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  {confirm.kind === "remove"
                    ? "They lose access to the newsroom straight away and are signed out everywhere. Their stories stay."
                    : "Their authenticator app and passkeys are cleared and they are signed out. They set up two-step sign-in again the next time they sign in."}
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirm(null)} className={btnSecondary}>
                Cancel
              </button>
              <button
                type="button"
                className={btnDanger}
                onClick={() => {
                  const m = confirm.member;
                  void (confirm.kind === "remove"
                    ? act(`remove-${m.email}`, () => adminApi(memberUrl(m.email), { method: "DELETE" }), `${displayName(m)} no longer has access.`)
                    : act(
                        `reset-${m.email}`,
                        () => adminApi(`${memberUrl(m.email)}/reset-security`, { method: "POST" }),
                        `Sign-in reset for ${displayName(m)}. They'll set up two-step sign-in again next time.`
                      ));
                }}
              >
                {confirm.kind === "remove" ? "Remove from team" : "Reset sign-in"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
