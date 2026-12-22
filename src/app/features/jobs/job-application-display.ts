import { JobApplicationStatus, JobInterview } from '../../core/models/job.model';

/** The simple status a candidate sees (owner decision, 22 December 2026). */
export type CandidateStatus = 'Sent' | 'In review' | 'Interview' | 'Offer' | 'Hired' | 'Not selected';

export function candidateStatus(status: JobApplicationStatus | string): CandidateStatus {
  switch (status) {
    case 'reviewing':
    case 'shortlisted':
      return 'In review';
    case 'interview':
      return 'Interview';
    case 'offer':
      return 'Offer';
    case 'hired':
      return 'Hired';
    case 'rejected':
      return 'Not selected';
    default:
      return 'Sent';
  }
}

/** Status names reviewers see. */
export const REVIEW_STATUS_LABELS: Record<JobApplicationStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer',
  hired: 'Hired',
  rejected: 'Not selected',
};

function stamp(millis: number): string {
  return new Date(millis).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Escapes text for an iCalendar value (RFC 5545 §3.3.11). */
function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Folds lines longer than 75 characters, as iCalendar requires. */
function fold(line: string): string {
  const parts: string[] = [];
  for (let rest = line; rest.length; rest = rest.slice(73)) parts.push(rest.slice(0, 73));
  return parts.join('\r\n ');
}

export function interviewLocation(interview: Pick<JobInterview, 'mode' | 'place' | 'link'>): string {
  return interview.mode === 'video' ? interview.link : interview.place;
}

/** A calendar file (.ics) for Apple Calendar, Outlook and others. */
export function interviewIcs(id: string, title: string, employer: string, interview: JobInterview, now = Date.now()): string {
  const description = [interviewLocation(interview), interview.message, interview.contact ? `Contact: ${interview.contact}` : '']
    .filter(Boolean)
    .join('\n\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zebron//Jobs//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:interview-${id}@zebron.org`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(interview.startsAt)}`,
    `DTEND:${stamp(interview.startsAt + interview.minutes * 60000)}`,
    `SUMMARY:${icsText(`Interview: ${title} (${employer})`)}`,
    `LOCATION:${icsText(interviewLocation(interview))}`,
    `DESCRIPTION:${icsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n');
}

/** A Google Calendar "add event" address. */
export function interviewGoogleCalendarUrl(title: string, employer: string, interview: JobInterview): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Interview: ${title} (${employer})`,
    dates: `${stamp(interview.startsAt)}/${stamp(interview.startsAt + interview.minutes * 60000)}`,
    details: [interviewLocation(interview), interview.message].filter(Boolean).join('\n\n'),
    location: interviewLocation(interview),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** "Tue 5 Jan 2027, 10:00" in the given time zone. */
export function interviewTime(startsAt: number, timeZone: string, locale = 'en-GB'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(startsAt);
  } catch {
    return new Date(startsAt).toISOString();
  }
}
