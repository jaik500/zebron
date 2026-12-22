import { describe, expect, it } from 'vitest';

import { checkInterviewInput, interviewEmail, interviewWhen } from '../../functions/src/job-applications-core';
import { candidateStatus, interviewGoogleCalendarUrl, interviewIcs } from '../../src/app/features/jobs/job-application-display';
import { reviewableOrganization } from '../../src/app/features/companies/company-posters';

const NOW = Date.UTC(2027, 0, 4, 8, 0);
const START = Date.UTC(2027, 0, 5, 9, 0); // 10:00 in Douala
const valid = { startsAt: START, minutes: 30, mode: 'video', link: 'https://meet.example.com/abc', place: '', message: 'Bring your ID', contact: 'hr@example.com', timeZone: 'Africa/Douala' };

describe('Interview checks (jobApplicationAction)', () => {
  it('accepts a video interview and drops the address', () => {
    const result = checkInterviewInput({ ...valid, place: 'ignored' }, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.place).toBe('');
      expect(result.value.link).toBe('https://meet.example.com/abc');
      expect(result.value.contact).toBe('hr@example.com');
    }
  });

  it('needs a time in the coming year, a sensible length, an address or https link, and a known time zone', () => {
    expect(checkInterviewInput({ ...valid, startsAt: NOW - 3600000 }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, startsAt: NOW + 400 * 86400000 }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, minutes: 5 }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, link: 'http://meet.example.com' }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, mode: 'in-person', place: '' }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, mode: 'phone', place: '', link: '' }, NOW).ok).toBe(true);
    expect(checkInterviewInput({ ...valid, timeZone: 'Mars/Base' }, NOW).ok).toBe(false);
    expect(checkInterviewInput({ ...valid, mode: 'carrier pigeon' }, NOW).ok).toBe(false);
  });

  it('writes the time in the interviewer\'s time zone and one email with a calendar link', () => {
    expect(interviewWhen(START, 'Africa/Douala')).toBe('Tuesday, 5 January 2027 at 10:00 (Africa/Douala)');
    const checked = checkInterviewInput(valid, NOW);
    if (!checked.ok) throw new Error(checked.error);
    const first = interviewEmail('Ada', 'Assistant', 'Zebron', checked.value, false, 'https://zebron.org');
    expect(first.subject).toBe('Interview invitation: Assistant');
    expect(first.text).toContain('calendar.google.com');
    expect(first.text).toContain('Contact: hr@example.com');
    expect(interviewEmail('Ada', 'Assistant', 'Zebron', checked.value, true, 'https://zebron.org').subject).toBe('Interview changed: Assistant');
  });
});

describe('What candidates see (My applications)', () => {
  it('maps staff statuses to the simple statuses', () => {
    expect(candidateStatus('new')).toBe('Sent');
    expect(candidateStatus('reviewing')).toBe('In review');
    expect(candidateStatus('shortlisted')).toBe('In review');
    expect(candidateStatus('interview')).toBe('Interview');
    expect(candidateStatus('offer')).toBe('Offer');
    expect(candidateStatus('hired')).toBe('Hired');
    expect(candidateStatus('rejected')).toBe('Not selected');
    expect(candidateStatus('anything')).toBe('Sent');
  });

  it('builds a calendar file and a Google Calendar link in UTC', () => {
    const interview = { ...valid, mode: 'in-person' as const, place: 'Akwa, Douala; 2nd floor', link: '' };
    const ics = interviewIcs('job-1_u1', 'Assistant', 'Zebron', interview, NOW);
    expect(ics).toContain('DTSTART:20270105T090000Z');
    expect(ics).toContain('DTEND:20270105T093000Z');
    expect(ics).toContain('LOCATION:Akwa\\, Douala\\; 2nd floor');
    expect(ics.split('\r\n').every((line) => line.length <= 75)).toBe(true);
    expect(interviewGoogleCalendarUrl('Assistant', 'Zebron', interview)).toContain('dates=20270105T090000Z%2F20270105T093000Z');
  });
});

describe('Who reviews an organization\'s applications', () => {
  const claims = { zorg: { 'org-1': 'org_manager', 'org-2': 'org_member' } };
  it('includes managers, by company page or organization id', () => {
    expect(reviewableOrganization(claims, 'acme', ['org-1'])).toBe('org-1');
    expect(reviewableOrganization(claims, 'org-1', [])).toBe('org-1');
    expect(reviewableOrganization(claims, 'org-2', ['org-2'])).toBeNull();
    expect(reviewableOrganization({}, 'org-1', ['org-1'])).toBeNull();
  });
});
