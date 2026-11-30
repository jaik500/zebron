/**
 * Appointments: the booking engine's time arithmetic (pure functions, no
 * Firebase). Used by functions/src/appointments/appointments.ts and tested
 * in tests/unit/appointment-slots.test.ts.
 *
 * Times a business enters (opening hours, staff hours) are wall-clock times
 * in its time zone ("09:00" in America/New_York). Bookings are stored as
 * exact moments (milliseconds since 1970, UTC). These helpers convert
 * between the two, including across daylight-saving changes.
 */

export type Weekday = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";
export const WEEKDAYS: readonly Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** "09:00"–"17:30" on one day. */
export interface TimeRange {
  start: string;
  end: string;
}

/** Ranges per weekday; a missing or empty day is closed. */
export type WeeklyHours = Partial<Record<Weekday, TimeRange[]>>;

/** An exact period: [start, end) in milliseconds. */
export interface Period {
  start: number;
  end: number;
}

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isTime(value: unknown): value is string {
  return typeof value === "string" && HHMM.test(value);
}

export function isDate(value: unknown): value is string {
  return typeof value === "string" && DATE.test(value);
}

/** Minutes since midnight for "HH:MM". */
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Whether a name is a time zone this runtime knows ("America/New_York"). */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || !value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock parts of a moment in a time zone. */
function partsIn(ms: number, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number } {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const parts = Object.fromEntries(format.formatToParts(new Date(ms)).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

/** The time zone's offset from UTC at that moment, in minutes. */
function offsetMinutes(ms: number, timeZone: string): number {
  const parts = partsIn(ms, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return Math.round((asUtc - Math.floor(ms / 60000) * 60000) / 60000);
}

/**
 * The exact moment of a wall-clock time on a date in a time zone.
 * A time that doesn't exist (skipped by the spring daylight-saving jump)
 * lands an hour off; opening hours never fall in that gap in practice.
 */
export function zonedMoment(date: string, time: string, timeZone: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const guess = Date.UTC(year, month - 1, day) + minutesOf(time) * 60000;
  let moment = guess - offsetMinutes(guess, timeZone) * 60000;
  // Second pass: the offset at the result can differ from the guess's (DST days).
  moment = guess - offsetMinutes(moment, timeZone) * 60000;
  return moment;
}

/** "YYYY-MM-DD" of a moment in a time zone. */
export function dateIn(ms: number, timeZone: string): string {
  const parts = partsIn(ms, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

/** The weekday of a calendar date (no time zone involved). */
export function weekdayOf(date: string): Weekday {
  const [year, month, day] = date.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/** The same date n days later ("2026-12-31" + 1 → "2027-01-01"). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

/** Ranges of a day as exact periods (overnight ranges are ignored). */
export function periodsOn(date: string, ranges: readonly TimeRange[] | undefined, timeZone: string): Period[] {
  return (ranges ?? [])
    .filter((range) => isTime(range.start) && isTime(range.end) && minutesOf(range.end) > minutesOf(range.start))
    .map((range) => ({ start: zonedMoment(date, range.start, timeZone), end: zonedMoment(date, range.end, timeZone) }));
}

/** The parts of each period in `periods` that also fall in `within`. */
export function intersect(periods: readonly Period[], within: readonly Period[]): Period[] {
  const result: Period[] = [];
  for (const period of periods) {
    for (const outer of within) {
      const start = Math.max(period.start, outer.start);
      const end = Math.min(period.end, outer.end);
      if (end > start) result.push({ start, end });
    }
  }
  return result.sort((a, b) => a.start - b.start);
}

export function overlaps(a: Period, b: Period): boolean {
  return a.start < b.end && b.start < a.end;
}

export interface StaffDay {
  id: string;
  /** This staff member's working periods that day (already intersected with business hours). */
  working: Period[];
  /** Booked appointments (including their buffer) and blocked time. */
  busy: Period[];
}

export interface SlotRequest {
  date: string;
  timeZone: string;
  /** Appointment length. */
  durationMinutes: number;
  /** Clean-up time after it, kept free too. */
  bufferMinutes: number;
  /** Start times are offered every this many minutes (e.g. 15). */
  stepMinutes: number;
  staff: StaffDay[];
  now: number;
  /** Earliest start: now plus this many minutes. */
  leadMinutes: number;
  /** Latest start: this many days after now. */
  maxAdvanceDays: number;
}

export interface Slot {
  /** Start, exact moment. */
  start: number;
  /** Staff free for the whole appointment and buffer. */
  staffIds: string[];
}

/**
 * Start times on one date, every `stepMinutes`, where at least one staff
 * member is working for the whole appointment plus buffer and has nothing
 * booked or blocked in that time.
 */
export function availableSlots(request: SlotRequest): Slot[] {
  const step = Math.max(5, Math.round(request.stepMinutes)) * 60000;
  const length = (Math.max(5, request.durationMinutes) + Math.max(0, request.bufferMinutes)) * 60000;
  const earliest = request.now + Math.max(0, request.leadMinutes) * 60000;
  const latest = request.now + Math.max(0, request.maxAdvanceDays) * 86400000;

  const byStart = new Map<number, string[]>();
  for (const member of request.staff) {
    for (const period of member.working) {
      // Starts aligned to the step from the start of the working period.
      for (let start = period.start; start + length <= period.end; start += step) {
        if (start < earliest || start > latest) continue;
        const candidate = { start, end: start + length };
        if (member.busy.some((busy) => overlaps(candidate, busy))) continue;
        const list = byStart.get(start) ?? [];
        list.push(member.id);
        byStart.set(start, list);
      }
    }
  }

  return [...byStart.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([start, staffIds]) => ({ start, staffIds: [...new Set(staffIds)].sort() }));
}

/**
 * Cleans weekly hours from a form: valid "HH:MM" ranges only, ending after
 * they start, at most 4 ranges a day, sorted. Unknown days are dropped.
 */
export function cleanWeeklyHours(value: unknown): WeeklyHours {
  const result: WeeklyHours = {};
  if (!value || typeof value !== "object") return result;
  for (const day of WEEKDAYS) {
    const ranges = (value as Record<string, unknown>)[day];
    if (!Array.isArray(ranges)) continue;
    const clean = ranges
      .filter((range): range is TimeRange =>
        !!range && typeof range === "object" &&
        isTime((range as TimeRange).start) && isTime((range as TimeRange).end) &&
        minutesOf((range as TimeRange).end) > minutesOf((range as TimeRange).start))
      .map((range) => ({ start: range.start, end: range.end }))
      .sort((a, b) => minutesOf(a.start) - minutesOf(b.start))
      .slice(0, 4);
    if (clean.length) result[day] = clean;
  }
  return result;
}
