import { describe, expect, it } from 'vitest';
import { isArchived, isLocked, isOnDashboard } from '../../src/app/features/training-groups/training-group.service';

const DAY = 24 * 60 * 60 * 1000;
const end = Date.UTC(2026, 10, 27);
const group = (over = {}) => ({ manualStatus: null, startDate: new Date(end - 10 * DAY), endDate: new Date(end), reopened: false, archived: false, ...over });
/** So many whole days after the end day is over. */
const after = (days: number) => end + (days + 1) * DAY;

describe('an ended training group', () => {
  it('leaves the dashboard after 7 days and is archived after 30', () => {
    expect(isOnDashboard(group(), end)).toBe(true);
    expect(isOnDashboard(group(), after(7) - 1)).toBe(true);
    expect(isOnDashboard(group(), after(7))).toBe(false);
    expect(isArchived(group(), after(30) - 1)).toBe(false);
    expect(isArchived(group(), after(30))).toBe(true);
  });
  it('can be archived at once, but only when it has ended', () => {
    expect(isArchived(group({ archived: true }), after(0))).toBe(true);
    expect(isOnDashboard(group({ archived: true }), after(0))).toBe(false);
    expect(isArchived(group({ archived: true }), end)).toBe(false);
  });
  it('stays when it is reopened or has no end date', () => {
    expect(isLocked(group({ reopened: true }), after(90))).toBe(false);
    expect(isOnDashboard(group({ reopened: true }), after(90))).toBe(true);
    expect(isOnDashboard(group({ endDate: null }), after(90))).toBe(true);
  });
});
