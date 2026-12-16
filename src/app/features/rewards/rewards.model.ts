/**
 * RondConnect rewards in the app: the program (rewardProgram/current) and a
 * member's record (rewardMembers/{uid}). Points are worked out only on the
 * server (functions/src/rewards.ts, rules in functions/src/rewards-policy.ts);
 * this file reads what it wrote.
 *
 * DEFAULT_PROGRAM must match functions/src/rewards-policy.ts (checked by
 * tests/unit/rewards-model.test.ts).
 */

export const REWARD_ACTIONS = [
  'invite',
  'helpful',
  'reach',
  'buyerContact',
  'companyPage',
  'jobPosted',
  'course',
  'exam',
  'activeWeek',
] as const;
export type RewardAction = (typeof REWARD_ACTIONS)[number];

export interface ActionRule {
  points: number;
  cap: number;
  period: 'day' | 'total';
  counted: boolean;
}

export interface RewardTier {
  key: 'bronze' | 'silver' | 'gold';
  points: number;
  rewardFcfa: number;
  reward: string;
}

export interface RewardProgram {
  active: boolean;
  name: string;
  country: string;
  startDate: string;
  endDate: string;
  budgetFcfa: number;
  minAccountAgeDays: number;
  examPassPercent: number;
  actions: Record<RewardAction, ActionRule>;
  tiers: RewardTier[];
  topPrizesFcfa: number[];
  lastProcessedDay: string;
}

export const DEFAULT_PROGRAM: RewardProgram = {
  active: false,
  name: 'Cameroon launch rewards',
  country: 'CM',
  startDate: '2027-01-11',
  endDate: '2027-02-21',
  budgetFcfa: 1000000,
  minAccountAgeDays: 7,
  examPassPercent: 70,
  actions: {
    invite: { points: 100, cap: 20, period: 'total', counted: true },
    helpful: { points: 20, cap: 3, period: 'day', counted: true },
    reach: { points: 1, cap: 30, period: 'day', counted: true },
    buyerContact: { points: 15, cap: 5, period: 'day', counted: false },
    companyPage: { points: 150, cap: 1, period: 'total', counted: true },
    jobPosted: { points: 30, cap: 10, period: 'total', counted: false },
    course: { points: 40, cap: 5, period: 'total', counted: true },
    exam: { points: 60, cap: 5, period: 'total', counted: true },
    activeWeek: { points: 30, cap: 6, period: 'total', counted: true },
  },
  tiers: [
    { key: 'bronze', points: 300, rewardFcfa: 1000, reward: '1,000 FCFA airtime or data (MTN or Orange)' },
    { key: 'silver', points: 1000, rewardFcfa: 3000, reward: '3,000 FCFA airtime or Mobile Money' },
    { key: 'gold', points: 2500, rewardFcfa: 7500, reward: '7,500 FCFA Mobile Money' },
  ],
  topPrizesFcfa: [50000, 30000, 20000, 10000, 10000, 10000, 10000, 10000, 10000, 10000],
  lastProcessedDay: '',
};

/** How each action is named and explained (English keys for the `t` pipe). */
export const ACTION_TEXT: Record<RewardAction, { label: string; detail: string }> = {
  invite: {
    label: 'A member you invited becomes active',
    detail: 'They sign up with your link, join the rewards with their own number, qualify, and use Zebron on 3 different days within 14 days.',
  },
  helpful: {
    label: 'Helpful contribution',
    detail: 'A public post that 3 or more different members react to or comment on (counted the day after you post it).',
  },
  reach: {
    label: 'Engaged reach',
    detail: 'A different signed-in member opens your post.',
  },
  buyerContact: {
    label: 'A buyer contacts you',
    detail: 'About your service or Market item.',
  },
  companyPage: {
    label: 'Company page claimed',
    detail: 'Your organization is approved by Zebron and its company page goes live.',
  },
  jobPosted: {
    label: 'Job posted',
    detail: 'By an approved organization on Zebron.',
  },
  course: {
    label: 'Course completed',
    detail: 'Each course counts once.',
  },
  exam: {
    label: 'Test Center exam passed',
    detail: 'Each exam counts once.',
  },
  activeWeek: {
    label: 'Active week',
    detail: 'You use Zebron on at least 3 days of a campaign week.',
  },
};

export const TIER_LABEL: Record<RewardTier['key'], string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };

export type MemberStatus = 'active' | 'excluded' | 'void';

export interface RewardMember {
  uid: string;
  name: string;
  enrolled: boolean;
  status: MemberStatus;
  payoutNumber: string;
  operator: 'mtn' | 'orange' | '';
  minor: boolean;
  inviteCode: string;
  invitedBy: string;
  qualified: boolean;
  points: number;
  byAction: Partial<Record<RewardAction, number>>;
  activeDays: string[];
  lastDay: string;
  enrolledAt: Date | null;
  statusNote: string;
  review: { note: string; at: Date | null } | null;
  payout: { amountFcfa: number; method: string; reference: string; at: Date | null } | null;
}

export interface LedgerDay {
  day: string;
  points: number;
  items: Partial<Record<RewardAction, number>>;
}

const text = (value: unknown, max = 500): string => (typeof value === 'string' ? value.slice(0, max) : '');
const whole = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const dateOf = (value: unknown): Date | null => {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
};
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * The stored program with defaults for anything missing (the server checks
 * it when it is saved).
 */
export function readProgram(data: Record<string, unknown> | undefined): RewardProgram {
  if (!data) return { ...DEFAULT_PROGRAM };
  const actions = {} as Record<RewardAction, ActionRule>;
  const stored = (data['actions'] ?? {}) as Record<string, Record<string, unknown>>;
  for (const key of REWARD_ACTIONS) {
    const fallback = DEFAULT_PROGRAM.actions[key];
    actions[key] = {
      points: whole(stored[key]?.['points'], fallback.points),
      cap: whole(stored[key]?.['cap'], fallback.cap),
      period: fallback.period,
      counted: fallback.counted,
    };
  }
  const storedTiers = Array.isArray(data['tiers']) ? (data['tiers'] as Record<string, unknown>[]) : [];
  const tiers = DEFAULT_PROGRAM.tiers.map((fallback) => {
    const found = storedTiers.find((tier) => tier?.['key'] === fallback.key);
    return {
      key: fallback.key,
      points: whole(found?.['points'], fallback.points),
      rewardFcfa: whole(found?.['rewardFcfa'], fallback.rewardFcfa),
      reward: text(found?.['reward'], 160) || fallback.reward,
    };
  });
  return {
    active: data['active'] === true,
    name: text(data['name'], 120) || DEFAULT_PROGRAM.name,
    country: 'CM',
    startDate: isDay(data['startDate']) ? data['startDate'] : DEFAULT_PROGRAM.startDate,
    endDate: isDay(data['endDate']) ? data['endDate'] : DEFAULT_PROGRAM.endDate,
    budgetFcfa: whole(data['budgetFcfa'], DEFAULT_PROGRAM.budgetFcfa),
    minAccountAgeDays: whole(data['minAccountAgeDays'], DEFAULT_PROGRAM.minAccountAgeDays),
    examPassPercent: whole(data['examPassPercent'], DEFAULT_PROGRAM.examPassPercent),
    actions,
    tiers,
    topPrizesFcfa: Array.isArray(data['topPrizesFcfa'])
      ? (data['topPrizesFcfa'] as unknown[]).filter((value): value is number => typeof value === 'number')
      : DEFAULT_PROGRAM.topPrizesFcfa,
    lastProcessedDay: isDay(data['lastProcessedDay']) ? data['lastProcessedDay'] : '',
  };
}

export function readMember(uid: string, data: Record<string, unknown> | undefined): RewardMember | null {
  if (!data) return null;
  const review = data['review'] as Record<string, unknown> | undefined;
  const payout = data['payout'] as Record<string, unknown> | undefined;
  const status = data['status'];
  const operator = data['operator'];
  return {
    uid,
    name: text(data['name'], 120),
    enrolled: data['enrolled'] === true,
    status: status === 'excluded' || status === 'void' ? status : 'active',
    payoutNumber: text(data['payoutNumber'], 20),
    operator: operator === 'mtn' || operator === 'orange' ? operator : '',
    minor: data['minor'] === true,
    inviteCode: text(data['inviteCode'], 12),
    invitedBy: text(data['invitedBy'], 128),
    qualified: data['qualified'] === true,
    points: whole(data['points'], 0),
    byAction: (data['byAction'] ?? {}) as Partial<Record<RewardAction, number>>,
    activeDays: Array.isArray(data['activeDays']) ? (data['activeDays'] as unknown[]).filter(isDay) : [],
    lastDay: isDay(data['lastDay']) ? data['lastDay'] : '',
    enrolledAt: dateOf(data['enrolledAt']),
    statusNote: text(data['statusNote']),
    review: review ? { note: text(review['note']), at: dateOf(review['at']) } : null,
    payout: payout
      ? { amountFcfa: whole(payout['amountFcfa'], 0), method: text(payout['method'], 60), reference: text(payout['reference'], 120), at: dateOf(payout['at']) }
      : null,
  };
}

/** The highest tier reached, or null. */
export function tierFor(points: number, tiers: RewardTier[]): RewardTier | null {
  let reached: RewardTier | null = null;
  for (const tier of tiers) if (points >= tier.points) reached = tier;
  return reached;
}

/** The next tier and how far it is (null at Gold). */
export function nextTier(points: number, tiers: RewardTier[]): { tier: RewardTier; missing: number; percent: number } | null {
  const tier = tiers.find((candidate) => points < candidate.points);
  if (!tier) return null;
  return { tier, missing: tier.points - points, percent: Math.max(0, Math.min(100, Math.floor((points / tier.points) * 100))) };
}

/** The calendar day in Douala (UTC+1, no summer time). */
export function doualaDay(ms: number): string {
  return new Date(ms + 3600000).toISOString().slice(0, 10);
}

/**
 * What an admin may pay a member: a top-10 prize (by rank among members who
 * may be paid) or their tier's reward; 0 when nothing is due.
 */
export function suggestedPayout(rank: number, member: RewardMember, program: RewardProgram): number {
  if (!member.enrolled || member.status !== 'active' || !member.qualified) return 0;
  const tier = tierFor(member.points, program.tiers);
  const tierReward = tier?.rewardFcfa ?? 0;
  const prize = rank >= 1 && rank <= program.topPrizesFcfa.length && tier ? program.topPrizesFcfa[rank - 1] : 0;
  return Math.max(prize, tierReward);
}

/** A CSV cell (quotes doubled; a leading = + - @ is escaped so spreadsheets do not run it). */
export function csvCell(value: string | number): string {
  let cell = String(value);
  if (/^[=+\-@]/.test(cell)) cell = `'${cell}`;
  return /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

/** The address a member shares to invite people. */
export function inviteLink(origin: string, code: string): string {
  return `${origin}/rewards?ref=${encodeURIComponent(code)}`;
}

export const REF_STORAGE_KEY = 'zebron.rewards.ref';
export const TRACK_STORAGE_KEY = 'zebron.rewards.track';

export interface PayoutRow {
  rank: number;
  member: RewardMember;
  tier: RewardTier | null;
  /** FCFA still to pay (0 when not payable or already paid). */
  due: number;
}

/**
 * The payout list (Admin → Rewards and its CSV), from members ordered by
 * points. Someone already paid keeps their rank, so nobody else moves up
 * into their prize, but nothing more is due.
 */
export function payoutRows(members: RewardMember[], program: RewardProgram): PayoutRow[] {
  let payable = 0;
  return members.map((member, index) => {
    const eligible = member.status === 'active' && member.qualified;
    if (eligible) payable++;
    return {
      rank: index + 1,
      member,
      tier: tierFor(member.points, program.tiers),
      due: eligible && !member.payout ? suggestedPayout(payable, member, program) : 0,
    };
  });
}
