/**
 * Appointments: dates and times on the booking page, always shown in the
 * business's time zone (where the appointment happens).
 */

export function localeFor(language: string): string {
  return language === 'fr' ? 'fr-CA' : 'en-US';
}

/** "YYYY-MM-DD" of a moment in a time zone. */
export function dateInZone(moment: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(moment);
}

/** Hour of the day (0–23) of a moment in a time zone. */
export function hourInZone(moment: number, timeZone: string): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(moment));
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Calendar days (no time zone involved): "Tue", "1", "Dec". */
export function dayParts(date: string, language: string): { weekday: string; day: string; month: string } {
  const [year, month, day] = date.split('-').map(Number);
  const value = Date.UTC(year, month - 1, day, 12);
  const locale = localeFor(language);
  return {
    weekday: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday: 'short' }).format(value),
    day: String(day),
    month: new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'short' }).format(value),
  };
}

/** "Tuesday, December 1" for a calendar day. */
export function longDate(date: string, language: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(localeFor(language), { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(Date.UTC(year, month - 1, day, 12));
}

/** "9:30 AM" / "9 h 30" in the business's time zone. */
export function timeOf(moment: number, timeZone: string, language: string): string {
  return new Intl.DateTimeFormat(localeFor(language), { timeZone, hour: 'numeric', minute: '2-digit' }).format(moment);
}

/** "Tuesday, December 1, 2026 at 9:30 AM" in the business's time zone. */
export function whenOf(moment: number, timeZone: string, language: string): string {
  const locale = localeFor(language);
  const date = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(moment);
  return `${date} · ${timeOf(moment, timeZone, language)}`;
}

/** Whether the visitor's device is in another time zone than the business. */
export function differentTimeZone(timeZone: string): boolean {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone !== timeZone;
  } catch {
    return false;
  }
}

export function priceOf(cents: number, currency: string, language: string): string {
  if (!cents) return '';
  try {
    return new Intl.NumberFormat(localeFor(language), { style: 'currency', currency, minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function durationOf(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** An .ics calendar file for the appointment (works with Apple, Google and Outlook calendars). */
export function calendarFile(event: { title: string; start: number; end: number; location: string; description: string; uid: string }): string {
  const stamp = (moment: number) => new Date(moment).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escape = (value: string) => value.replace(/[\\;,]/g, (character) => `\\${character}`).replace(/\r?\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zebron//Appointments//EN',
    'BEGIN:VEVENT',
    `UID:${event.uid}@zebron.org`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(event.end)}`,
    `SUMMARY:${escape(event.title)}`,
    ...(event.location ? [`LOCATION:${escape(event.location)}`] : []),
    ...(event.description ? [`DESCRIPTION:${escape(event.description)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadCalendarFile(content: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
