const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/**
 * Deterministic UTC date formatters that avoid locale/timezone hydration
 * mismatches and require no runtime clock access during static prerendering.
 */
export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  const month = MONTHS_SHORT[date.getUTCMonth()];
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  return `${month} ${day}, ${year}`;
}

export function formatLongDateTime(isoString: string): string {
  const date = new Date(isoString);
  const month = MONTHS_LONG[date.getUTCMonth()];
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  const hours24 = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${month} ${day}, ${year} · ${hours12}:${minutes} ${period} UTC`;
}

export function formatTimeUTC(isoString: string): string {
  const date = new Date(isoString);
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes} UTC`;
}

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** "Monday, December 14, 2026" (UTC). */
export function formatLongDate(isoString: string): string {
  const date = new Date(isoString);
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS_LONG[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

/** "4m ago", "3h ago", "2d ago"; null when older than a week or in the future. */
export function formatTimeAgo(isoString: string, now: number): string | null {
  const diff = now - Date.parse(isoString);
  if (!Number.isFinite(diff) || diff < 0) return null;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days <= 7 ? `${days}d ago` : null;
}

/**
 * "Dec 20, 2026, 06:23 pm IST" — India time, computed from UTC so it is the
 * same on the server and in the browser (no hydration mismatch).
 */
export function formatIstDateTime(isoString: string): string {
  const ist = new Date(new Date(isoString).getTime() + 330 * 60 * 1000);
  const month = MONTHS_SHORT[ist.getUTCMonth()];
  const hours24 = ist.getUTCHours();
  const hours12 = String(hours24 % 12 || 12).padStart(2, "0");
  const minutes = String(ist.getUTCMinutes()).padStart(2, "0");
  const period = hours24 >= 12 ? "pm" : "am";
  return `${month} ${ist.getUTCDate()}, ${ist.getUTCFullYear()}, ${hours12}:${minutes} ${period} IST`;
}
