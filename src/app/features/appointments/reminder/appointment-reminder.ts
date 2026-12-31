import type { LearnerNotification } from '../../notifications/learner-notification.service';

/**
 * The small notice before an appointment: which one to show, and where it
 * fits. Pure functions (tests/unit/appointment-reminder.test.ts).
 */

/** The notice stays this long after the start. */
export const STAYS_AFTER_START_MINUTES = 5;
const MINUTE = 60_000;

export type NearAppointment = LearnerNotification & { startsAt: number };

/** The next appointment with a reminder that is not closed or read, the soonest first. */
export function nextReminder(items: readonly LearnerNotification[], now: number): NearAppointment | null {
  return items
    .filter((item): item is NearAppointment => item.kind === 'bookings' && !item.read && !!item.startsAt && now < item.startsAt + STAYS_AFTER_START_MINUTES * MINUTE)
    .sort((a, b) => a.startsAt - b.startsAt)[0] ?? null;
}

/** Whole minutes until the start; 0 when it is time. */
export function minutesLeft(startsAt: number, now: number): number {
  return Math.max(0, Math.ceil((startsAt - now) / MINUTE));
}

/** Milliseconds until the text changes: the next whole minute before the start, or the end of the notice. */
export function nextChange(startsAt: number, now: number): number {
  const left = startsAt - now;
  if (left <= 0) return Math.max(1000, left + STAYS_AFTER_START_MINUTES * MINUTE + 50);
  return (left % MINUTE || MINUTE) + 50;
}

/** Pages where it never shows: customers and children may be looking. */
export function hiddenOn(url: string): boolean {
  return /^\/(book|kids|stories|cm\/jeux|cm\/histoires)(?:[/?#]|$)/.test(url);
}

/**
 * How far above the bottom of the screen the notice sits, in pixels, given
 * the top of a bar fixed at the bottom of the page (Save, Send), or null.
 * A fixed area taller than 40% of the screen is a whole page (Messages): the
 * notice then keeps clear of its last lines, where the message box is.
 */
export function clearanceAbove(barTop: number | null, screenHeight: number): number {
  if (barTop === null || barTop >= screenHeight) return 0;
  const height = screenHeight - barTop;
  return height > screenHeight * 0.4 ? 96 : Math.ceil(height);
}
