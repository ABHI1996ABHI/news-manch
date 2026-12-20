/** Story summary ("In short" box under the headline), written by an editor. */

/** What editors aim for; the counter turns amber past it. */
export const SUMMARY_TARGET_WORDS = 100;
/** Hard limit: well past the target, so a long draft isn't cut mid-edit. */
export const SUMMARY_MAX_WORDS = 150;
export const SUMMARY_MAX_CHARS = 1200;

export function summaryWordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Plain text, single spaces, within the limits; "" when empty. */
export function cleanSummary(text: string | undefined): string {
  const words = (text ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  return words.slice(0, SUMMARY_MAX_WORDS).join(" ").slice(0, SUMMARY_MAX_CHARS);
}
