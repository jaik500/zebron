import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PROGRAM,
  MemberState,
  NO_FACTS,
  RewardProgram,
  addDays,
  cameroonMobile,
  campaignWeek,
  checkJoin,
  checkProgram,
  dayStartMs,
  doualaDay,
  helpfulPostsByAuthor,
  inviteCounts,
  isInviteCode,
  newInviteCode,
  programFrom,
  scoreDay,
  tierFor,
} from '../../functions/src/rewards-policy';

/** RondConnect rewards: the rules the daily points job applies. */
const program: RewardProgram = { ...DEFAULT_PROGRAM, active: true, startDate: '2027-01-11', endDate: '2027-02-21' };
const fresh = (): MemberState => ({
  points: 0, byAction: {}, counts: {}, courseIds: [], quizIds: [], weeksCounted: [], activeDays: [],
});

describe('rewards: days in Douala', () => {
  it('uses Douala time (UTC+1) for days', () => {
    expect(doualaDay(Date.parse('2027-01-11T23:30:00Z'))).toBe('2027-01-12');
    expect(doualaDay(Date.parse('2027-01-11T22:59:00Z'))).toBe('2027-01-11');
    expect(new Date(dayStartMs('2027-01-12')).toISOString()).toBe('2027-01-11T23:00:00.000Z');
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01');
  });

  it('numbers the campaign weeks from the first day', () => {
    expect(campaignWeek(program, '2027-01-10')).toBe(-1);
    expect(campaignWeek(program, '2027-01-11')).toBe(0);
    expect(campaignWeek(program, '2027-01-17')).toBe(0);
    expect(campaignWeek(program, '2027-01-18')).toBe(1);
    expect(campaignWeek(program, '2027-02-21')).toBe(5);
    expect(campaignWeek(program, '2027-02-22')).toBe(-1);
  });
});

describe('rewards: joining', () => {
  const now = Date.parse('2027-01-12T10:00:00Z');
  const form = { payoutNumber: '6 70 00 00 00', operator: 'mtn', birthDate: '2000-05-01', acceptRules: true };

  it('accepts Cameroon mobile numbers in the usual forms', () => {
    for (const raw of ['670000000', '+237 670 000 000', '00237670000000', '237-67-00-00-000', '6.70.00.00.00']) {
      expect(cameroonMobile(raw)).toBe('+237670000000');
    }
    for (const raw of ['222000000', '+33612345678', '67000000', 'abc', '', 670000000]) {
      expect(cameroonMobile(raw)).toBeNull();
    }
  });

  it('checks the number, operator, age and the rules', () => {
    expect(checkJoin(form, now)).toEqual({
      ok: true, value: { payoutNumber: '+237670000000', operator: 'mtn', birthDate: '2000-05-01', minor: false },
    });
    expect(checkJoin({ ...form, operator: 'camtel' }, now).ok).toBe(false);
    expect(checkJoin({ ...form, acceptRules: false }, now).ok).toBe(false);
    expect(checkJoin({ ...form, birthDate: '2030-01-01' }, now).ok).toBe(false);
    expect(checkJoin({ ...form, birthDate: '2013-01-01' }, now)).toEqual({ ok: false, message: 'You must be at least 15 to take part.' });
  });

  it('marks members aged 15 to 17 as minors (airtime or data only)', () => {
    const result = checkJoin({ ...form, birthDate: '2010-01-01' }, now);
    expect(result.ok && result.value.minor).toBe(true);
  });

  it('makes readable invitation codes', () => {
    const code = newInviteCode();
    expect(isInviteCode(code)).toBe(true);
    expect(code).not.toMatch(/[01OIL]/);
    expect(isInviteCode('ABC')).toBe(false);
    expect(isInviteCode('ABCDEFG0')).toBe(false);
  });
});

describe('rewards: the program', () => {
  it('fills a missing or broken program with the defaults', () => {
    expect(programFrom(undefined)).toEqual(DEFAULT_PROGRAM);
    const stored = programFrom({ active: true, actions: { reach: { points: 2, cap: 'x' } }, tiers: 'nope' });
    expect(stored.active).toBe(true);
    expect(stored.actions.reach).toEqual({ ...DEFAULT_PROGRAM.actions.reach, points: 2 });
    expect(stored.tiers).toEqual(DEFAULT_PROGRAM.tiers);
  });

  it('refuses a program with wrong values when an admin saves it', () => {
    expect(checkProgram({ ...DEFAULT_PROGRAM }).ok).toBe(true);
    expect(checkProgram({ ...DEFAULT_PROGRAM, endDate: '2027-01-01' }).ok).toBe(false);
    const tiers = DEFAULT_PROGRAM.tiers.map((tier) => (tier.key === 'silver' ? { ...tier, points: 100 } : tier));
    expect(checkProgram({ ...DEFAULT_PROGRAM, tiers })).toEqual({ ok: false, message: 'Bronze, Silver and Gold need increasing points.' });
  });

  it('keeps which actions are recorded fixed, whatever is saved', () => {
    const actions = { ...DEFAULT_PROGRAM.actions, jobPosted: { points: 30, cap: 10, period: 'day', counted: true } };
    const checked = checkProgram({ ...DEFAULT_PROGRAM, actions });
    expect(checked.ok && checked.value.actions.jobPosted).toEqual(DEFAULT_PROGRAM.actions.jobPosted);
  });

  it('gives the highest tier reached', () => {
    expect(tierFor(299, program.tiers)).toBeNull();
    expect(tierFor(300, program.tiers)?.key).toBe('bronze');
    expect(tierFor(2499, program.tiers)?.key).toBe('silver');
    expect(tierFor(9000, program.tiers)?.key).toBe('gold');
  });
});

describe('rewards: points for a day', () => {
  it('applies daily caps to helpful contributions and reach', () => {
    const result = scoreDay(program, '2027-01-12', fresh(), {
      ...NO_FACTS, helpfulPosts: ['a', 'b', 'c', 'd', 'a'], reachPeople: 45,
    });
    expect(result.earned).toEqual({ helpful: 60, reach: 30 });
    expect(result.total).toBe(90);
    expect(result.state.points).toBe(90);
  });

  it('counts each course and exam once, up to 5 in the campaign', () => {
    const before = { ...fresh(), courseIds: ['c1', 'c2', 'c3', 'c4'], counts: { course: 4 } };
    const result = scoreDay(program, '2027-01-12', before, { ...NO_FACTS, courseIds: ['c1', 'c5', 'c6'], quizIds: ['q1', 'q1'] });
    expect(result.earned).toEqual({ course: 40, exam: 60 });
    expect(result.state.courseIds).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
    expect(result.state.counts).toEqual({ course: 5, exam: 1 });
    const again = scoreDay(program, '2027-01-13', result.state, { ...NO_FACTS, courseIds: ['c7'], quizIds: ['q1'] });
    expect(again.total).toBe(0);
  });

  it('caps invited members at 20 and a company page at once', () => {
    const before = { ...fresh(), counts: { invite: 19, companyPage: 1 } };
    const result = scoreDay(program, '2027-01-12', before, { ...NO_FACTS, invitesCounted: 3, companyPages: ['org-2'] });
    expect(result.earned).toEqual({ invite: 100 });
  });

  it('gives nothing for actions Zebron does not record yet', () => {
    expect(program.actions.buyerContact.counted).toBe(false);
    expect(program.actions.jobPosted.counted).toBe(false);
  });

  it('gives active-week points on the last day of a week with 3+ active days', () => {
    const before = { ...fresh(), activeDays: ['2027-01-10', '2027-01-11', '2027-01-13', '2027-01-17'] };
    expect(scoreDay(program, '2027-01-16', before, NO_FACTS).total).toBe(0);
    const weekEnd = scoreDay(program, '2027-01-17', before, NO_FACTS);
    expect(weekEnd.earned).toEqual({ activeWeek: 30 });
    expect(weekEnd.state.weeksCounted).toEqual([0]);
    expect(scoreDay(program, '2027-01-17', weekEnd.state, NO_FACTS).total).toBe(0);
    const twoDays = { ...fresh(), activeDays: ['2027-01-18', '2027-01-20'] };
    expect(scoreDay(program, '2027-01-24', twoDays, NO_FACTS).total).toBe(0);
  });

  it('uses the points an admin set', () => {
    const custom = { ...program, actions: { ...program.actions, reach: { ...program.actions.reach, points: 2, cap: 10 } } };
    expect(scoreDay(custom, '2027-01-12', fresh(), { ...NO_FACTS, reachPeople: 50 }).total).toBe(20);
  });
});

describe('rewards: helpful contributions and invitations', () => {
  const always = () => true;

  it('needs 3 distinct people other than the author', () => {
    const result = helpfulPostsByAuthor([
      { postId: 'p1', authorId: 'a', people: ['a', 'x', 'x', 'y'] },
      { postId: 'p2', authorId: 'a', people: ['x', 'y', 'z'] },
    ], always);
    expect(result.get('a')).toEqual(['p2']);
  });

  it('counts the same friends once a day for the same author', () => {
    const result = helpfulPostsByAuthor([
      { postId: 'p1', authorId: 'a', people: ['x', 'y', 'z'] },
      { postId: 'p2', authorId: 'a', people: ['x', 'y', 'z'] },
      { postId: 'p3', authorId: 'b', people: ['x', 'y', 'z'] },
    ], always);
    expect(result.get('a')).toEqual(['p1']);
    expect(result.get('b')).toEqual(['p3']);
  });

  it('ignores accounts that are too new', () => {
    const result = helpfulPostsByAuthor([{ postId: 'p1', authorId: 'a', people: ['x', 'y', 'new'] }], (uid) => uid !== 'new');
    expect(result.size).toBe(0);
  });

  it('counts an invited member after 3 active days within 14 days of signing up', () => {
    const invitee = {
      enrolled: true, qualified: true, status: 'active', signupDay: '2027-01-11',
      activeDays: ['2027-01-11', '2027-01-15', '2027-01-24', '2027-01-25'],
    };
    expect(inviteCounts(invitee, '2027-01-23')).toBe(false);
    expect(inviteCounts(invitee, '2027-01-24')).toBe(true);
    expect(inviteCounts({ ...invitee, activeDays: ['2027-01-11', '2027-01-15', '2027-01-25'] }, '2027-01-30')).toBe(false);
    expect(inviteCounts({ ...invitee, enrolled: false }, '2027-01-24')).toBe(false);
    expect(inviteCounts({ ...invitee, qualified: false }, '2027-01-24')).toBe(false);
    expect(inviteCounts({ ...invitee, status: 'void' }, '2027-01-24')).toBe(false);
  });
});
