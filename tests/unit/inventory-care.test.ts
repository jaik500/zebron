import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/inventory/care-core';
import * as model from '../../src/app/features/inventory/care/care-model';

const DAY = '2026-12-23';
const line = (kind: core.ReminderKind, id: string, date: string): core.DueLine => ({ kind, id, name: id, detail: '', date, storeId: '' });

describe('reminders', () => {
  it('looks ahead for what ends and back for what is late', () => {
    expect(core.windowOf('warranty', DAY)).toEqual({ from: '2026-11-23', to: '2027-01-22' });
    expect(core.windowOf('service', DAY)).toEqual({ from: '2025-12-23', to: '2027-01-06' });
    expect(core.windowOf('order', DAY)).toEqual({ from: '2025-12-23', to: '2026-12-22' });
  });

  it('tells once when it comes near and once more on the day', () => {
    const lines = [line('warranty', 'a', '2026-12-30')];
    const first = core.freshLines(lines, [], DAY);
    expect(first.fresh).toHaveLength(1);
    expect(core.freshLines(lines, first.told, '2026-12-24').fresh).toEqual([]);
    const day = core.freshLines(lines, first.told, '2026-12-30');
    expect(day.fresh).toHaveLength(1);
    expect(core.freshLines(lines, day.told, '2026-12-31').fresh).toEqual([]);
    // A new date is news; what is done is forgotten.
    expect(core.freshLines([line('warranty', 'a', '2027-01-10')], first.told, DAY).fresh).toHaveLength(1);
    expect(core.freshLines([], first.told, DAY).told).toEqual([]);
  });

  it('says it in one sentence', () => {
    const lines = [line('warranty', 'a', DAY), line('warranty', 'b', DAY), line('service', 'c', DAY)];
    expect(core.describeDue(lines, false)).toBe('1 service due, 2 warranties ending');
    expect(core.describeDue(lines, true)).toBe('1 entretien à faire, 2 garanties qui se terminent');
  });

  it('has everything on until it is switched off', () => {
    expect(Object.values(core.checkReminders(undefined)).every(Boolean)).toBe(true);
    expect(core.checkReminders({ low: false, x: 1 })).toMatchObject({ low: false, order: true });
  });
});

describe('maintenance', () => {
  it('adds months without jumping over a short one', () => {
    for (const add of [core.addMonths, model.addMonths]) {
      expect([add('2026-01-31', 1), add('2024-01-31', 1), add('2026-12-23', 6), add('2026-11-30', 3)]).toEqual(['2026-02-28', '2024-02-29', '2027-06-23', '2027-02-28']);
    }
  });

  it('checks a service and works out the next one', () => {
    expect(core.checkService({ doneOn: '2026-12-20', cost: '5000', note: ' Oil ' }, 6, DAY)).toEqual({ doneOn: '2026-12-20', nextServiceAt: '2027-06-20', note: 'Oil', cost: 5000 });
    expect(core.checkService({}, null, DAY)).toMatchObject({ doneOn: DAY, nextServiceAt: '' });
    expect(() => core.checkService({ doneOn: '2026-12-24' }, null, DAY)).toThrow(/future/);
    expect(() => core.checkService({ nextServiceAt: DAY }, null, DAY)).toThrow(/after/);
  });

  it('gives a plan without a date its next date, never in the past', () => {
    expect(core.planService({ serviceEveryMonths: 3, nextServiceAt: '' }, DAY, DAY).nextServiceAt).toBe('2027-03-23');
    expect(core.planService({ serviceEveryMonths: 3, nextServiceAt: '' }, '2026-01-01', DAY).nextServiceAt).toBe(DAY);
    expect(core.planService({ serviceEveryMonths: null, nextServiceAt: '' }, DAY, DAY).nextServiceAt).toBe('');
  });
});

describe('the web app’s copy', () => {
  it('has the same reminders', () => {
    expect(model.REMINDER_KINDS).toEqual(core.REMINDER_KINDS);
    expect(model.dueLink(line('order', 'p1', DAY))).toEqual(['orders', 'p1']);
    expect(model.groupDue([line('low', 'x', DAY), line('service', 'y', DAY)]).map((group) => group.kind)).toEqual(['service', 'low']);
  });
});
