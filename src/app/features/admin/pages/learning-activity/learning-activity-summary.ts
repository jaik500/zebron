/**
 * Admin → Learning activity: the numbers at the top of the page, worked out
 * from the rows the page already has (pure functions, unit-tested in
 * tests/unit/learning-activity-summary.test.ts).
 */

export type ActivityPeriod = 'today' | '7d' | '30d' | 'all';

export const PERIOD_LABELS: Record<ActivityPeriod, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  all: 'All loaded',
};

/** The first moment of the period (null: no limit). Today starts at local midnight. */
export function periodStart(period: ActivityPeriod, now: Date = new Date()): Date | null {
  if (period === 'all') return null;
  if (period === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const days = period === '7d' ? 7 : 30;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export function inPeriod(value: Date | null, start: Date | null): boolean {
  if (!start) return true;
  return !!value && value.getTime() >= start.getTime();
}

export interface SummaryInput {
  progress: readonly { userId: string; status: string; updatedAt: Date | null; completedAt: Date | null }[];
  results: readonly { userId: string; score: number; completedAt: Date | null }[];
  certificates: readonly { revoked: boolean; issuedAt: Date | null }[];
}

export interface ActivitySummary {
  /** Different people who studied a lesson or took a test in the period. */
  activeLearners: number;
  /** Courses with progress in the period that aren't finished. */
  coursesInProgress: number;
  /** Courses finished in the period. */
  coursesCompleted: number;
  /** Tests and final exams taken in the period. */
  testsTaken: number;
  /** Their average score (null: none taken). */
  averageScore: number | null;
  /** Certificates issued in the period (revoked ones not counted). */
  certificatesIssued: number;
}

export function summarize(input: SummaryInput, start: Date | null): ActivitySummary {
  const learners = new Set<string>();

  let coursesInProgress = 0;
  let coursesCompleted = 0;
  for (const row of input.progress) {
    if (inPeriod(row.updatedAt, start)) {
      if (row.userId) learners.add(row.userId);
      if (row.status !== 'completed') coursesInProgress += 1;
    }
    if (row.status === 'completed' && inPeriod(row.completedAt, start)) {
      coursesCompleted += 1;
    }
  }

  const results = input.results.filter((row) => inPeriod(row.completedAt, start));
  for (const row of results) {
    if (row.userId) learners.add(row.userId);
  }
  const averageScore = results.length
    ? Math.round(results.reduce((sum, row) => sum + row.score, 0) / results.length)
    : null;

  const certificatesIssued = input.certificates.filter((row) => !row.revoked && inPeriod(row.issuedAt, start)).length;

  return {
    activeLearners: learners.size,
    coursesInProgress,
    coursesCompleted,
    testsTaken: results.length,
    averageScore,
    certificatesIssued,
  };
}

/** "just now", "5 min ago", "3 h ago", "2 days ago", else the date. */
export function timeAgo(value: Date | null, now: Date = new Date()): string {
  if (!value) return '—';
  const seconds = Math.max(0, Math.round((now.getTime() - value.getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`;
  return value.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
