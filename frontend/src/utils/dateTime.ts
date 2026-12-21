/** Minutes since midnight for "HH:MM" (0 if it can't be read). */
export const minutesOfDay = (time: string): number => {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
};

/** The time part of "YYYY-MM-DD HH:MM". */
export const timeOf = (dateTime: string): string => dateTime.split(' ')[1] ?? '';

/** The date part of "YYYY-MM-DD HH:MM". */
export const dateOf = (dateTime: string): string => dateTime.slice(0, 10);

/** A screening that starts before this (17:30) counts as daytime. */
export const EVENING_CUTOFF_MINUTES = 17 * 60 + 30;

export const isBeforeEvening = (time: string): boolean => minutesOfDay(time) < EVENING_CUTOFF_MINUTES;

/** "2027-01-20 9:30" → "2027-01-20 09:30", so that date-times compare as strings. */
export const sortableDateTime = (dateTime: string): string => dateTime.replace(/ (\d):/, ' 0$1:');

export const compareTimeStrings = (a: string, b: string): number => minutesOfDay(a) - minutesOfDay(b);

/** Day of the week (0 = Sunday) of a "YYYY-MM-DD" date. */
export const dayOfWeek = (date: string): number => new Date(`${date}T12:00:00Z`).getUTCDay();

const HEBREW_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

export const addDays = (date: string, days: number): string => {
  const moved = new Date(`${date}T12:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
};

/** "2026-12-04" → "4.12" (or "4.12.2026" with the year). */
export const formatDayMonth = (date: string, withYear = false): string => {
  const [year = '', month = '', day = ''] = date.split('-');
  return `${Number(day)}.${Number(month)}${withYear ? `.${year}` : ''}`;
};

/**
 * "Today · 21.12 | יום שני", "24.12 | יום חמישי". The year is shown when it isn't the current
 * one, or always (history).
 */
export const formatDateHeader = (date: string, today: string, alwaysYear = false): string => {
  const day = formatDayMonth(date, alwaysYear || date.slice(0, 4) !== today.slice(0, 4));
  const relative = date === today ? 'Today · ' : date === addDays(today, 1) ? 'Tomorrow · ' : '';
  return `${relative}${day} | יום ${HEBREW_DAYS[dayOfWeek(date)] ?? ''}`;
};

const israelClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** The wall clock in Israel as "YYYY-MM-DD HH:MM", comparable with screening times. */
export const getNowInIsrael = (now: Date = new Date()): string => {
  const parts = Object.fromEntries(israelClock.formatToParts(now).map((part) => [part.type, part.value]));
  return `${parts.year ?? ''}-${parts.month ?? ''}-${parts.day ?? ''} ${parts.hour ?? ''}:${parts.minute ?? ''}`;
};

/** Today's date in Israel as YYYY-MM-DD; the schedule follows local days. */
export const getTodayInIsrael = (): string => dateOf(getNowInIsrael());
