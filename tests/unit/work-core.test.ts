import { describe, expect, it } from 'vitest';

import {
  LIMITS, Task, Who, WorkError, addComment, addDays, dayIn, followUp, mayGiveTo, mayManage, maySee, moveTask, newTask, nextDue, readTask, readTeam,
} from '../../functions/src/work-core';

const TODAY = '2026-12-28';
const ALINE = { uid: 'aline', name: 'Aline' };
const BRICE = { uid: 'brice', name: 'Brice' };
const make = (more: Record<string, unknown> = {}, to = ALINE, by = BRICE): Task => newTask(readTask({ title: 'Count the till', ...more }, TODAY), to, by, 1);
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return error instanceof WorkError ? error.id : String(error);
  }
  return 'accepted';
};

describe('My work: days', () => {
  it('uses the time zone of the organization, and Cameroon when it has none', () => {
    const late = Date.parse('2026-12-31T23:30:00Z');
    expect(dayIn('Africa/Douala', late)).toBe('2027-01-01');
    expect(dayIn('America/New_York', late)).toBe('2026-12-31');
    for (const zone of [undefined, null, '', 'Nowhere/Town']) expect(dayIn(zone, late)).toBe('2027-01-01');
  });

  it('finds the next day of a repeating task', () => {
    expect(nextDue('2026-12-28', 'day', 0, TODAY)).toBe('2026-12-29');
    // Done late: today's is still to do, the days in between are not made up.
    expect(nextDue('2026-12-27', 'day', 0, TODAY)).toBe('2026-12-28');
    expect(nextDue('2026-12-01', 'day', 0, TODAY)).toBe('2026-12-28');
    expect(nextDue('2026-12-28', 'week', 0, TODAY)).toBe('2027-01-04');
    expect(nextDue('2026-12-08', 'week', 0, TODAY)).toBe('2026-12-29');
    expect(nextDue('2026-12-31', 'month', 31, TODAY)).toBe('2027-01-31');
  });

  it('keeps the 31st through short months and a leap year', () => {
    const days = ['2027-01-31'];
    for (let index = 0; index < 4; index++) days.push(nextDue(days[index], 'month', 31, TODAY));
    expect(days).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
    expect(nextDue('2028-01-30', 'month', 30, TODAY)).toBe('2028-02-29');
  });
});

describe('My work: a task', () => {
  it('needs a title and a real day', () => {
    expect(refusal(() => readTask({}, TODAY))).toBe('ZPLT-WRK-003');
    expect(refusal(() => readTask(null, TODAY))).toBe('ZPLT-WRK-003');
    for (const due of ['2026-02-30', 'tomorrow', '2031-01-01', 5]) expect(refusal(() => readTask({ title: 'Call', due }, TODAY))).toBe('ZPLT-WRK-004');
    expect(refusal(() => readTask({ title: 'Call', due: '2026-12-27' }, TODAY))).toBe('ZPLT-WRK-005');
    expect(refusal(() => readTask({ title: 'Call', repeat: 'week' }, TODAY))).toBe('ZPLT-WRK-006');
    expect(readTask({ title: ' Call ', due: TODAY, repeat: 'yearly', high: 'yes' }, TODAY)).toEqual({ title: 'Call', note: '', due: TODAY, high: false, repeat: 'none', repeatDay: 0 });
  });

  it('can be changed while it is late, without a new day', () => {
    const late = { ...make(), due: '2026-12-20' };
    expect(readTask({ title: 'Count again', due: '2026-12-20' }, TODAY, late).due).toBe('2026-12-20');
    expect(refusal(() => readTask({ title: 'Count again', due: '2026-12-21' }, TODAY, late))).toBe('ZPLT-WRK-005');
  });

  it('keeps the 31st when a monthly task is changed in a short month', () => {
    const task = { ...make({ due: '2027-01-31', repeat: 'month' }), due: '2027-02-28' };
    expect(task.repeatDay).toBe(31);
    expect(readTask({ title: 'Rent', due: '2027-02-28', repeat: 'month' }, TODAY, task).repeatDay).toBe(31);
    expect(readTask({ title: 'Rent', due: '2027-03-15', repeat: 'month' }, TODAY, task).repeatDay).toBe(15);
  });

  it('moves, says why it is blocked, and closes with its day', () => {
    const task = make();
    expect(refusal(() => moveTask(task, 'cancelled', '', TODAY))).toBe('ZPLT-WRK-007');
    expect(refusal(() => moveTask(task, 'blocked', ' ', TODAY))).toBe('ZPLT-WRK-009');
    moveTask(task, 'blocked', 'No key', TODAY);
    expect(task).toMatchObject({ state: 'blocked', reason: 'No key', open: true });
    moveTask(task, 'done', 'No key', TODAY);
    expect(task).toMatchObject({ state: 'done', reason: '', open: false, closedOn: TODAY });
    moveTask(task, 'todo', '', TODAY);
    expect(task).toMatchObject({ open: true, closedOn: '' });
    task.state = 'cancelled';
    expect(refusal(() => moveTask(task, 'todo', '', TODAY))).toBe('ZPLT-WRK-008');
  });

  it('is followed by the next one only when it repeats', () => {
    expect(followUp(make({ due: TODAY }), TODAY, 2)).toBeNull();
    const task = make({ due: TODAY, repeat: 'day', note: 'Both tills', high: true });
    addComment(task, ALINE, 'Done early', 2);
    expect(followUp(task, TODAY, 5)).toMatchObject({ due: addDays(TODAY, 1), note: 'Both tills', high: true, repeat: 'day', state: 'todo', comments: [], assigneeUid: 'aline', byUid: 'brice', own: false, revision: 1 });
  });

  it('takes a limited number of comments', () => {
    const task = make();
    expect(refusal(() => addComment(task, ALINE, ' ', 1))).toBe('ZPLT-WRK-010');
    for (let index = 0; index < LIMITS.comments; index++) addComment(task, ALINE, 'x'.repeat(900), index);
    expect(task.comments[0].text).toHaveLength(LIMITS.comment);
    expect(refusal(() => addComment(task, ALINE, 'More', 1))).toBe('ZPLT-WRK-011');
  });
});

describe('My work: who may do what', () => {
  const who = (uid: string, rank: number, led: string[] = []): Who => ({ uid, rank, led: new Set(led) });
  const staff = who('aline', 2);
  const colleague = who('didier', 2);
  const lead = who('brice', 2, ['aline', 'grace']);
  const manager = who('paul', 3);

  it('gives to oneself, to the own team, and as a manager to everybody', () => {
    expect(['aline', 'didier'].map((uid) => mayGiveTo(staff, uid))).toEqual([true, false]);
    expect(['brice', 'aline', 'didier'].map((uid) => mayGiveTo(lead, uid))).toEqual([true, true, false]);
    expect(mayGiveTo(manager, 'didier')).toBe(true);
  });

  it('shows a given task to the person, the one who gave it, the lead and managers', () => {
    const task = make({}, ALINE, { uid: 'paul', name: 'Paul' });
    expect([staff, colleague, lead, manager].map((person) => maySee(person, task))).toEqual([true, false, true, true]);
    expect([staff, colleague, lead, manager].map((person) => mayManage(person, task))).toEqual([false, false, true, true]);
  });

  it('keeps a task somebody wrote down for themselves private, also from managers', () => {
    const own = make({}, ALINE, ALINE);
    expect(own.own).toBe(true);
    expect([staff, colleague, lead, manager].map((person) => maySee(person, own))).toEqual([true, false, false, false]);
    expect(mayManage(staff, own)).toBe(true);
  });

  it('does not let a lead change what a manager gave the lead', () => {
    expect(mayManage(who('brice', 2, ['aline', 'brice']), make({}, BRICE, { uid: 'paul', name: 'Paul' }))).toBe(false);
  });
});

describe('My work: a team', () => {
  const people = [ALINE, BRICE, ...Array.from({ length: 40 }, (_, index) => ({ uid: `p${index}`, name: `P${index}` }))];

  it('has a name, a lead and people who are staff', () => {
    expect(readTeam({ name: ' Shop ', leadUid: 'brice', memberUids: ['aline', 'aline', 'brice'] }, people)).toEqual({ name: 'Shop', leadUid: 'brice', leadName: 'Brice', members: [ALINE] });
    expect(refusal(() => readTeam({ leadUid: 'brice' }, people))).toBe('ZPLT-WRK-012');
    expect(refusal(() => readTeam({ name: 'Shop', leadUid: 'pupil' }, people))).toBe('ZPLT-WRK-013');
    expect(refusal(() => readTeam({ name: 'Shop', leadUid: 'brice', memberUids: people.slice(2, 33).map((person) => person.uid) }, people))).toBe('ZPLT-WRK-014');
    expect(refusal(() => readTeam({ name: 'Shop', leadUid: 'brice', memberUids: ['pupil'] }, people))).toBe('ZPLT-WRK-015');
  });
});
