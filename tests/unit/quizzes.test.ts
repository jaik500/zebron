import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SETTINGS, HOUR_MS, LOGO_MAX, aboutFrom, aboutProblems, checkAbout, checkSettings, isActive, mostOpen, publicSponsor, timesFor,
} from '../../functions/src/weekly-quiz-core';
import { matchesFilters, postText, sponsorTotals } from '../../src/app/features/admin/pages/quiz/quiz-admin.model';
import { quizTitle } from '../../src/app/features/quiz/quiz.model';

const LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const sponsor = { name: ' Invented  Clinic ', url: 'https://www.example.com', logo: LOGO, agreement: 'AGR-7', allowed: true };
const about = { kind: 'other', title: { en: 'Healthy teeth', fr: 'Des dents saines' }, openHours: 72, sponsor };

describe('several quizzes', () => {
  it('reads a quiz stored before there were several as a Quiz of the Week', () => {
    expect(aboutFrom({ title: { en: 'x' }, sponsor })).toEqual({ kind: 'weekly', title: { en: '', fr: '' }, openHours: 24, sponsor: null });
  });

  it('checks the title, the site, the logo and the agreement', () => {
    const checked = checkAbout(about);
    expect(checked.ok && checked.value.sponsor?.name).toBe('Invented Clinic');
    expect(checked.ok && aboutProblems(checked.value)).toEqual([]);
    for (const url of ['http://www.example.com', 'javascript:alert(1)', 'example.com', 'https://localhost', 'https://a:b@example.com']) {
      expect(checkAbout({ ...about, sponsor: { ...sponsor, url } }).ok, url).toBe(false);
    }
    for (const logo of ['https://www.example.com/logo.png', 'data:image/svg+xml;base64,AAAA', LOGO + '"><script>', 'data:image/png;base64,' + 'A'.repeat(LOGO_MAX)]) {
      expect(checkAbout({ ...about, sponsor: { ...sponsor, logo } }).ok).toBe(false);
    }
    expect(aboutProblems(aboutFrom({ kind: 'other', sponsor: {} }))).toHaveLength(4);
    expect(aboutProblems(aboutFrom({ kind: 'other', title: about.title }))).toEqual([]);
  });

  it('never gives members the agreement', () => {
    expect(publicSponsor(aboutFrom(about).sponsor)).toEqual({ name: 'Invented Clinic', url: 'https://www.example.com', logo: LOGO });
    expect(publicSponsor(null)).toBeNull();
  });

  it('counts the quizzes open at the same moment, not those that only touch or follow each other', () => {
    const open = (from: number, to: number) => ({ opensAt: from, closesAt: to });
    expect(mostOpen([], open(0, 10))).toBe(1);
    expect(mostOpen([open(10, 20), open(-5, 0)], open(0, 10))).toBe(1);
    expect(mostOpen([open(0, 3), open(5, 8)], open(0, 10))).toBe(2);
    expect(mostOpen([open(-5, 6), open(5, 8)], open(0, 10))).toBe(3);
  });

  it('is active while people can answer or pick, and not during the check', () => {
    const times = timesFor(0, { ...DEFAULT_SETTINGS, prizesOn: true });
    expect([-1, 0, 25 * HOUR_MS, 49 * HOUR_MS, times.endsAt].map((at) => isActive(times, at))).toEqual([false, true, false, true, false]);
    expect(isActive(timesFor(0, DEFAULT_SETTINGS), 49 * HOUR_MS)).toBe(false);
  });

  it('accepts settings from a page opened before the new number existed', () => {
    const { openAtOnce: _, ...old } = DEFAULT_SETTINGS;
    expect(checkSettings({ ...old })).toMatchObject({ ok: true, value: { openAtOnce: 3 } });
    expect(checkSettings({ ...DEFAULT_SETTINGS, openAtOnce: 6 }).ok).toBe(false);
  });

  it('shows titles, filters, the post and the totals', () => {
    const title = { en: 'Healthy teeth', fr: 'Des dents saines' };
    expect([quizTitle({ kind: 'other', title }, 'fr'), quizTitle({ kind: 'weekly', title }, 'fr')]).toEqual(['Des dents saines', '']);
    expect(matchesFilters({ phase: 'checking', sponsored: true }, 'finished', 'with')).toBe(true);
    expect(matchesFilters({ phase: 'open', sponsored: false }, 'open', 'with')).toBe(false);
    const quiz = { opensAt: 0, closesAt: HOUR_MS, prizes: false, winners: 0, points: 0, total: 5, pass: 4 };
    const post = postText({ ...quiz, title, sponsor: 'Invented Clinic' }, 'https://zebron.org/community/quiz/x');
    expect(post).toContain('Quiz « Des dents saines »');
    expect(post).toContain('Sponsored by Invented Clinic.');
    expect(postText({ ...quiz, title: { en: '', fr: '' } }, 'x')).toContain('Quiz of the Week: 5 questions');
    expect(sponsorTotals({ ...quiz, title, opened: 9, took: 7, perfect: 3 })).toContain('Sent their answers: 7');
  });
});
