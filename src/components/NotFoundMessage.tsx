import Link from "next/link";

/** The "we couldn't find that" message (inside the site layout). */
export function NotFoundMessage() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
        404 — Dispatch Not Found
      </p>
      <h1 className="mt-3 font-editorial text-4xl font-bold text-stone-950">
        We couldn’t find that story or section.
      </h1>
      <p className="mt-4 text-base text-stone-600">
        The link may have expired or the article may have moved to another desk.
      </p>
      <div className="mt-8">
        <Link
          href="/"
          className="inline-block rounded-xs bg-stone-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-stone-800 transition-colors"
        >
          Return to Front Page
        </Link>
      </div>
    </div>
  );
}
