"use client";

import { useEffect, useState } from "react";

const english = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const hindi = new Intl.DateTimeFormat("hi-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * Today's date in India, in English and Hindi. Filled in on the reader's
 * device so cached pages never show a stale date.
 */
export function TodayDate({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!now) return <span className={className} aria-hidden="true">&nbsp;</span>;
  return (
    <time dateTime={now.toISOString().slice(0, 10)} className={className}>
      {english.format(now)}
      <span className="hidden text-stone-500 sm:inline"> · {hindi.format(now)}</span>
    </time>
  );
}
