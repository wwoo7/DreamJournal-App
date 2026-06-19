// Locale-aware formatting of computed values (Intl, per CLAUDE.md). UI strings are
// English; numbers/dates are formatted at runtime.

/** Epoch ms → "MM/DD/YYYY - Weekday" (e.g. "05/27/2026 - Wednesday"). */
export function formatDreamDate(ts: number | Date, locale = 'en-US'): string {
  const d = ts instanceof Date ? ts : new Date(ts);
  const date = new Intl.DateTimeFormat(locale, {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  }).format(d);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d);
  return `${date} - ${weekday}`;
}

/** Seconds → "mm:ss" (e.g. 503 → "08:23"). */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
