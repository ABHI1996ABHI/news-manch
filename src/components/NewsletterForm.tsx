"use client";

import { FormEvent, useId, useState } from "react";

type State = "idle" | "sending" | "done" | "error";

interface NewsletterFormProps {
  source?: "footer" | "article";
  /** Dark background (footer). */
  tone?: "dark" | "light";
}

export function NewsletterForm({ source = "footer", tone = "dark" }: NewsletterFormProps) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, company }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setState("done");
      setMessage("You're on the list. Thanks for subscribing!");
      setEmail("");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const dark = tone === "dark";
  return (
    <form onSubmit={submit} noValidate={false} className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-describedby={`${id}-status`}
          className={`min-w-0 flex-1 rounded-md border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 ${
            dark
              ? "border-ink-600 bg-white text-ink-950 placeholder-stone-500"
              : "border-stone-300 bg-white text-ink-950 placeholder-stone-400"
          }`}
        />
        {/* Honeypot for bots: hidden from people and screen readers. */}
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="absolute left-[-9999px] h-px w-px opacity-0"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 cursor-pointer"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
          {state === "sending" ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        aria-live="polite"
        className={`mt-2 min-h-5 text-xs ${
          state === "error" ? (dark ? "text-red-300" : "text-red-700") : dark ? "text-emerald-300" : "text-emerald-700"
        }`}
      >
        {message}
      </p>
    </form>
  );
}
