import { Availability, AvailabilityDay } from '../../core/models/availability.model';

/**
 * Whether a resource is open, from its opening hours (Admin → Resources →
 * Availability), in the visitor's local time. Unknown when no hours were
 * entered.
 */
export interface OpenState {
  /** true = open now, false = closed now, null = no hours to tell. */
  open: boolean | null;
  /** "Open now · until 5:00 PM", "Opens at 9:00 AM", "Closed today"… */
  label: string;
  /** The same in English with {time} left in, for the | t pipe ("Open now · until {time}"). */
  text: string;
  /** The time for {time}, written for the language ("5:00 PM", "17 h"). */
  params?: { time: string };
}

const DAY_KEYS: (keyof Availability)[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const minutes = (value: string | undefined): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value?.trim() ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/** 540 → "9:00 AM"; in French 540 → "9 h", 1050 → "17 h 30". */
export function clockLabel(total: number, language = 'en'): string {
  const hours = Math.floor(total / 60) % 24;
  const mins = String(total % 60).padStart(2, '0');
  if (language.startsWith('fr')) return mins === '00' ? `${hours} h` : `${hours} h ${mins}`;
  return `${hours % 12 || 12}:${mins} ${hours >= 12 ? 'PM' : 'AM'}`;
}

/** A state whose text has no time in it. */
const fixed = (open: boolean | null, text: string): OpenState => ({ open, label: text, text });

/** A state with a time: label in English, text and params for the | t pipe. */
const timed = (open: boolean, text: string, total: number, language: string): OpenState => ({
  open,
  label: text.replace('{time}', clockLabel(total)),
  text,
  params: { time: clockLabel(total, language) },
});

export function openState(availability: Availability | undefined, now = new Date(), language = 'en'): OpenState {
  if (!availability) {
    return fixed(null, '');
  }
  if (availability.alwaysAvailable) {
    return fixed(true, 'Open 24/7');
  }

  const today = availability[DAY_KEYS[now.getDay()]] as AvailabilityDay | undefined;
  const hasHours = DAY_KEYS.some((key) => {
    const day = availability[key] as AvailabilityDay | undefined;
    return !!day?.open;
  });
  if (!hasHours) {
    return fixed(null, availability.byAppointment ? 'By appointment' : '');
  }
  if (!today?.open) {
    return fixed(false, 'Closed today');
  }

  const opens = minutes(today.openTime);
  const closes = minutes(today.closeTime);
  if (opens === null || closes === null) {
    return fixed(null, 'Open today');
  }
  const current = now.getHours() * 60 + now.getMinutes();
  // Closing after midnight (e.g. 6 PM – 2 AM) counts as the same evening.
  const closesAt = closes <= opens ? closes + 24 * 60 : closes;
  if (current >= opens && current < closesAt) {
    return timed(true, 'Open now · until {time}', closes, language);
  }
  if (current < opens) {
    return timed(false, 'Opens at {time}', opens, language);
  }
  return fixed(false, 'Closed now');
}
