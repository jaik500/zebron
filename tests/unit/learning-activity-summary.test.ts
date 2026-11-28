import { describe, expect, it } from 'vitest';

import { inPeriod, periodStart, summarize, timeAgo } from '../../src/app/features/admin/pages/learning-activity/learning-activity-summary';

/** Admin → Learning activity: the numbers at the top of the page. */
describe('Learning activity summary', () => {
  const now = new Date(2026, 10, 28, 15, 0, 0);
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3600_000);

  it('starts periods at local midnight, 7 and 30 days back, or not at all', () => {
    expect(periodStart('today', now)).toEqual(new Date(2026, 10, 28));
    expect(periodStart('7d', now)!.getTime()).toBe(now.getTime() - 7 * 86400_000);
    expect(periodStart('all', now)).toBeNull();
    expect(inPeriod(null, null)).toBe(true);
    expect(inPeriod(null, now)).toBe(false);
  });

  it('counts different learners, courses, tests, average score and certificates in the period', () => {
    const summary = summarize(
      {
        progress: [
          { userId: 'a', status: 'in_progress', updatedAt: hoursAgo(1), completedAt: null },
          { userId: 'b', status: 'completed', updatedAt: hoursAgo(2), completedAt: hoursAgo(2) },
          { userId: 'c', status: 'in_progress', updatedAt: hoursAgo(24 * 10), completedAt: null },
        ],
        results: [
          { userId: 'a', score: 80, completedAt: hoursAgo(3) },
          { userId: 'd', score: 61, completedAt: hoursAgo(5) },
          { userId: 'e', score: 10, completedAt: hoursAgo(24 * 9) },
        ],
        certificates: [
          { revoked: false, issuedAt: hoursAgo(2) },
          { revoked: true, issuedAt: hoursAgo(2) },
        ],
      },
      periodStart('7d', now),
    );
    expect(summary).toEqual({
      activeLearners: 3,
      coursesInProgress: 1,
      coursesCompleted: 1,
      testsTaken: 2,
      averageScore: 71,
      certificatesIssued: 1,
    });
  });

  it('has no average score when no test was taken', () => {
    expect(summarize({ progress: [], results: [], certificates: [] }, null).averageScore).toBeNull();
  });

  it('says how long ago', () => {
    expect(timeAgo(null, now)).toBe('—');
    expect(timeAgo(new Date(now.getTime() - 20_000), now)).toBe('just now');
    expect(timeAgo(new Date(now.getTime() - 5 * 60_000), now)).toBe('5 min ago');
    expect(timeAgo(hoursAgo(3), now)).toBe('3 h ago');
    expect(timeAgo(hoursAgo(24), now)).toBe('1 day ago');
    expect(timeAgo(hoursAgo(72), now)).toBe('3 days ago');
  });
});
