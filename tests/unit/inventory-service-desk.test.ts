import { describe, expect, it } from 'vitest';
import { startsEarly } from '../../src/app/features/inventory/service-desk/service-desk-model';
import {
  DEFAULT_CHANGE_RULES,
  DEFAULT_HOURS,
  TicketNow,
  addOpenMinutes,
  changeStep,
  checkAnswers,
  checkChange,
  checkDesk,
  checkOffer,
  checkProblem,
  deskOf,
  needsApproval,
  openMinutes,
  runClock,
} from '../../functions/src/inventory/service-desk-core';

/** Cameroon time (UTC+1). 21 December 2026 is a Monday. */
const at = (day: string, time: string) => Date.parse(`${day}T${time}:00+01:00`);
const hours = DEFAULT_HOURS;
const refused = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    return (error as { id: string }).id;
  }
  return '';
};

describe('opening hours', () => {
  it('counts only opening hours, over the night and a closed Sunday', () => {
    expect(addOpenMinutes(at('2026-12-21', '09:00'), 60, hours)).toBe(at('2026-12-21', '10:00'));
    expect(addOpenMinutes(at('2026-12-21', '17:30'), 60, hours)).toBe(at('2026-12-22', '08:30'));
    expect(addOpenMinutes(at('2026-12-26', '17:00'), 120, hours)).toBe(at('2026-12-28', '09:00'));
    expect(addOpenMinutes(at('2026-12-27', '12:00'), 30, hours)).toBe(at('2026-12-28', '08:30'));
    expect(addOpenMinutes(at('2026-12-21', '06:00'), 600, hours)).toBe(at('2026-12-21', '18:00'));
  });

  it('measures between two moments, the opposite of adding', () => {
    expect(openMinutes(at('2026-12-26', '17:00'), at('2026-12-28', '09:00'), hours)).toBe(120);
    expect(openMinutes(at('2026-12-27', '09:00'), at('2026-12-27', '15:00'), hours)).toBe(0);
    const start = at('2026-12-23', '11:17');
    for (const minutes of [1, 59, 600, 1234, 9000]) expect(openMinutes(start, addOpenMinutes(start, minutes, hours), hours)).toBe(minutes);
  });
});

describe('response times', () => {
  const desk = deskOf({ on: true, services: { mail: { name: 'E-mail', targets: { urgent: { answer: 1, solve: 2 }, high: { answer: 1, solve: 4 }, normal: { answer: 2, solve: 10 }, low: { answer: 4, solve: 20 } } } } });
  const created = at('2026-12-21', '09:00');
  const ticket = (change: Partial<TicketNow> = {}): TicketNow => ({ status: 'open', priority: 'normal', createdAt: created, answeredAt: null, solvedAt: null, serviceIds: [], ...change });

  it('waits first for an answer, then for the solution', () => {
    const first = runClock(null, ticket(), desk, created);
    expect(first).toMatchObject({ answerLate: false, solveLate: false, nextDue: at('2026-12-22', '09:00') });
    const answered = runClock(first, ticket({ status: 'in_progress', answeredAt: at('2026-12-21', '10:00') }), desk, at('2026-12-21', '10:00'));
    expect(answered).toMatchObject({ answerLate: false, nextDue: answered.solveDue });
    const solved = runClock(answered, ticket({ status: 'resolved', solvedAt: at('2026-12-22', '10:00') }), desk, at('2026-12-22', '10:00'));
    expect(solved).toMatchObject({ solveLate: false, nextDue: null, solvedAt: at('2026-12-22', '10:00') });
  });

  it('a late answer stays late', () => {
    const first = runClock(null, ticket({ priority: 'urgent' }), desk, created);
    expect(first.answerDue).toBe(at('2026-12-21', '10:00'));
    expect(runClock(first, ticket({ priority: 'urgent', answeredAt: at('2026-12-21', '10:05') }), desk, at('2026-12-21', '10:05')).answerLate).toBe(true);
  });

  it('does not count the time spent waiting for the person who asked', () => {
    const first = runClock(null, ticket(), desk, created);
    const waiting = runClock(first, ticket({ status: 'waiting_on_requester', answeredAt: at('2026-12-21', '10:00') }), desk, at('2026-12-21', '10:00'));
    expect(waiting).toMatchObject({ nextDue: null, solveLate: false });
    const back = runClock(waiting, ticket({ status: 'open' }), desk, at('2026-12-22', '10:00'));
    expect(back.waited).toBe(600);
    expect(openMinutes(first.solveDue, back.solveDue, hours)).toBe(600);
    expect(back.answeredAt).toBe(at('2026-12-21', '10:00'));
  });

  it('a ticket opened again goes on from where it was', () => {
    const solved = runClock(null, ticket({ status: 'resolved', solvedAt: at('2026-12-21', '11:00') }), desk, at('2026-12-21', '11:00'));
    const again = runClock(solved, ticket(), desk, at('2026-12-23', '11:00'));
    expect(again).toMatchObject({ solvedAt: null, waited: 1200, solveLate: false });
  });

  it('takes the times of the linked service', () => {
    expect(runClock(null, ticket({ serviceIds: ['other', 'mail'] }), desk, created)).toMatchObject({ serviceId: 'mail', serviceName: 'E-mail', answerDue: at('2026-12-21', '11:00') });
    expect(runClock(null, ticket({ serviceIds: ['other'] }), desk, created).serviceId).toBe('');
  });
});

describe('settings', () => {
  const good = { on: true, hours: { days: [5, 1, 1], from: 480, to: 1080 }, targets: {}, services: {}, changes: {} };
  it('fills in the usual times and keeps only known services', () => {
    const desk = checkDesk({ ...good, services: { a: { targets: { urgent: { answer: 2, solve: 3 } } }, gone: {} } }, new Map([['a', 'Tills']]));
    expect(desk.hours.days).toEqual([1, 5]);
    expect(Object.keys(desk.services)).toEqual(['a']);
    expect(desk.services['a']).toMatchObject({ name: 'Tills', targets: { urgent: { answer: 2, solve: 3 }, low: { answer: 20, solve: 100 } } });
    expect(desk.changes).toEqual(DEFAULT_CHANGE_RULES);
  });
  it('refuses times that cannot be', () => {
    expect(refused(() => checkDesk({ ...good, hours: { days: [], from: 480, to: 1080 } }, new Map()))).toBe('ZINV-SVC-001');
    expect(refused(() => checkDesk({ ...good, hours: { days: [1], from: 1080, to: 480 } }, new Map()))).toBe('ZINV-SVC-001');
    expect(refused(() => checkDesk({ ...good, targets: { low: { answer: 9, solve: 2 } } }, new Map()))).toBe('ZINV-SVC-001');
  });
  it('is off until somebody switches it on', () => expect(deskOf(undefined).on).toBe(false));
});

describe('problems, changes and services', () => {
  const now = at('2026-12-21', '09:00');
  const change = { title: 'New router', reason: 'Slow', plan: 'Swap it', fallback: 'Put the old one back', startAt: now + 3_600_000, endAt: now + 7_200_000 };
  it('a problem needs its cause, then its solution', () => {
    expect(checkProblem({ title: 'Printer jams' }).status).toBe('open');
    expect(refused(() => checkProblem({ title: 'Printer jams', status: 'known' }))).toBe('ZINV-PRB-001');
    expect(refused(() => checkProblem({ title: 'Printer jams', status: 'solved', cause: 'Worn roller' }))).toBe('ZINV-PRB-001');
  });
  it('a change is complete before it is sent', () => {
    expect(checkChange(change, true, now).title).toBe('New router');
    expect(checkChange({ title: 'New router' }, false, now).startAt).toBe(0);
    for (const missing of ['plan', 'fallback', 'startAt', 'endAt']) expect(refused(() => checkChange({ ...change, [missing]: '' }, true, now))).toBe('ZINV-CHG-001');
    expect(refused(() => checkChange({ ...change, startAt: now - 7_200_000 }, true, now))).toBe('ZINV-CHG-001');
  });
  it('who approves follows what is affected', () => {
    expect([0, 1, 19, 20].map((count) => changeStep(DEFAULT_CHANGE_RULES, count)?.role)).toEqual(['manager', 'admin', 'admin', 'owner']);
    expect(changeStep({ ...DEFAULT_CHANGE_RULES, nothing: 'none' }, 0)).toBeNull();
  });
  it('nobody approves their own change; an owner alone goes ahead', () => {
    const step = changeStep(DEFAULT_CHANGE_RULES, 1);
    const owner = { uid: 'o', name: 'O', rank: 5 };
    expect(needsApproval(step, { uid: 'm', rank: 3 }, [owner])).toBe(true);
    expect(needsApproval(step, { uid: 'o', rank: 5 }, [owner])).toBe(false);
    expect(refused(() => needsApproval(step, { uid: 'm', rank: 3 }, [{ uid: 'm', name: 'M', rank: 3 }]))).toBe('ZINV-CHG-003');
    expect(needsApproval(null, { uid: 'm', rank: 3 }, [])).toBe(false);
  });
  it('a service asks its questions, and each is answered', () => {
    const offer = checkOffer({ name: 'New laptop', questions: ['For whom?', ' '], cost: 350000 });
    expect(offer).toMatchObject({ questions: ['For whom?'], approval: true, active: true, cost: 350000 });
    expect(checkAnswers(offer.questions, ['Awa'])).toEqual([{ question: 'For whom?', answer: 'Awa' }]);
    expect(refused(() => checkAnswers(offer.questions, []))).toBe('ZINV-SVC-003');
    expect(refused(() => checkOffer({ name: 'X' }))).toBe('ZINV-SVC-002');
  });
});

describe('starting a change before its time', () => {
  const planned = Date.UTC(2026, 11, 24, 10, 5);
  it('asks when it is more than an hour early, not when it is on time or late', () => {
    expect(startsEarly(planned, planned - 12 * 3_600_000)).toBe(true);
    expect(startsEarly(planned, planned - 30 * 60_000)).toBe(false);
    expect(startsEarly(planned, planned + 3_600_000)).toBe(false);
  });
});
