import { dateOf, dayOfWeek, timeOf } from './dateTime';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const monthName = (month: string): string => MONTHS[Number(month) - 1] ?? month;

/** "2026-09" → "September 2026" (or "Sep 2026" when short). */
export function formatMonth(yearMonth: string, short = false): string {
  const [year = '', month = ''] = yearMonth.split('-');
  const name = monthName(month);
  return `${short ? name.slice(0, 3) : name} ${year}`;
}

/** "2026-09-03 19:00" → "Thu 3 Sep 2026 · 19:00" (the time is left out if missing). */
export function formatShortDate(dateTime: string): string {
  const date = dateOf(dateTime);
  const [year = '', month = '', day = ''] = date.split('-');
  const time = timeOf(dateTime);
  const weekday = WEEKDAYS[dayOfWeek(date)] ?? '';
  return `${weekday} ${Number(day)} ${monthName(month).slice(0, 3)} ${year}${time === '' ? '' : ` · ${time}`}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_AFTER_MS = 36 * 60 * 60 * 1000;

/** "Updated 3 days ago" once the data is more than 36 hours old, otherwise null. */
export function staleLabel(updatedAt: string | null, now: number): string | null {
  const age = now - Date.parse(updatedAt ?? '');
  if (!(age > STALE_AFTER_MS)) return null;
  const days = Math.floor(age / DAY_MS);
  return `Updated ${days} ${days === 1 ? 'day' : 'days'} ago`;
}

/**
 * An English title without the stray punctuation that older saved data has ("Lady Nazca    '",
 * "DIGGER ("), or undefined when nothing readable is left ("97"). The scraper now does this too.
 */
export const cleanAltName = (name: string): string | undefined => {
  const cleaned = name.replace(/\s+/g, ' ').replace(/(?:\s+['"’”.(]+)+\s*$/, '').trim();
  return /\p{Script=Latin}/u.test(cleaned) ? cleaned : undefined;
};
