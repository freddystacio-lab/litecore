// Calendar-day helpers in the business time zone (BusinessSettings.timeZone).
// Timestamps are stored in UTC; a business day is [start of date, start of next date)
// in that zone, which is 23 or 25 hours long on daylight-saving transitions.

export const DEFAULT_BUSINESS_TIME_ZONE = 'America/Santiago';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type BusinessDayRange = {
  businessDate: string;
  from: Date;
  to: Date;
  timeZone: string;
};

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Calendar date (YYYY-MM-DD) of `instant` as seen in `timeZone`. */
export function businessDateOf(instant: Date, timeZone: string): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** True when `date` is a real YYYY-MM-DD calendar date. */
export function isCalendarDate(date: string): boolean {
  if (!DATE_PATTERN.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/** Range of the business day `date` in `timeZone`; defaults to today there. */
export function businessDayRange(
  timeZone: string,
  date?: string,
  now: Date = new Date(),
): BusinessDayRange {
  const businessDate = date ?? businessDateOf(now, timeZone);
  return {
    businessDate,
    from: startOfBusinessDay(businessDate, timeZone),
    to: startOfBusinessDay(nextCalendarDate(businessDate), timeZone),
    timeZone,
  };
}

/** First instant of the calendar day `date` in `timeZone`. */
export function startOfBusinessDay(date: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const midnightAsUtc = Date.UTC(year, month - 1, day);

  // Two passes settle the zone offset; on a DST change one candidate can fall on
  // the previous date (e.g. when local midnight does not exist), so keep the
  // earliest candidate that belongs to `date`.
  const first = midnightAsUtc - offsetMs(new Date(midnightAsUtc), timeZone);
  const second = midnightAsUtc - offsetMs(new Date(first), timeZone);
  const candidates = [first, second]
    .filter((instant) => businessDateOf(new Date(instant), timeZone) === date)
    .sort((a, b) => a - b);

  if (candidates.length === 0) {
    throw new Error(`Cannot resolve the start of ${date} in ${timeZone}.`);
  }
  return new Date(candidates[0]);
}

function nextCalendarDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** Offset of `timeZone` from UTC at `instant`, in milliseconds (UTC-3 => -3h). */
function offsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((entry) => entry.type === type)?.value);
  const localAsUtc = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  );
  return localAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
}
