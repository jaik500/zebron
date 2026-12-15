/**
 * RondConnect rewards (Cameroon launch campaign, docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md):
 * the rules, as pure functions. The callables and the daily points job are
 * in rewards.ts; tests in tests/unit/rewards-policy.test.ts.
 *
 * Points are worked out on the server once a day from records of what
 * members did (posts others engaged with, post views, courses, exams,
 * company pages, invited members who stay, active weeks). The browser never
 * writes points.
 */

/** The actions that earn points, in the order the rules page lists them. */
export const REWARD_ACTIONS = [
  "invite",
  "helpful",
  "reach",
  "buyerContact",
  "companyPage",
  "jobPosted",
  "course",
  "exam",
  "activeWeek",
] as const;
export type RewardAction = typeof REWARD_ACTIONS[number];

export interface ActionRule {
  points: number;
  cap: number;
  /** "day": at most `cap` a day; "total": at most `cap` in the campaign. */
  period: "day" | "total";
  /** False while Zebron does not record this action yet. */
  counted: boolean;
}

export interface RewardTier {
  key: "bronze" | "silver" | "gold";
  points: number;
  rewardFcfa: number;
  reward: string;
}

export interface RewardProgram {
  active: boolean;
  name: string;
  country: string;
  /** First and last day of the campaign, YYYY-MM-DD, Douala time. */
  startDate: string;
  endDate: string;
  budgetFcfa: number;
  minAccountAgeDays: number;
  /** A Test Center exam counts as passed from this score (percent). */
  examPassPercent: number;
  actions: Record<RewardAction, ActionRule>;
  tiers: RewardTier[];
  /** Top 10 prizes in FCFA, 1st first, instead of their tier. */
  topPrizesFcfa: number[];
  /** Last day the points job worked out (written by the job). */
  lastProcessedDay: string;
}

export const DEFAULT_PROGRAM: RewardProgram = {
  active: false,
  name: "Cameroon launch rewards",
  country: "CM",
  startDate: "2027-01-11",
  endDate: "2027-02-21",
  budgetFcfa: 1000000,
  minAccountAgeDays: 7,
  examPassPercent: 70,
  actions: {
    invite: {points: 100, cap: 20, period: "total", counted: true},
    helpful: {points: 20, cap: 3, period: "day", counted: true},
    reach: {points: 1, cap: 30, period: "day", counted: true},
    buyerContact: {points: 15, cap: 5, period: "day", counted: false},
    companyPage: {points: 150, cap: 1, period: "total", counted: true},
    jobPosted: {points: 30, cap: 10, period: "total", counted: false},
    course: {points: 40, cap: 5, period: "total", counted: true},
    exam: {points: 60, cap: 5, period: "total", counted: true},
    activeWeek: {points: 30, cap: 6, period: "total", counted: true},
  },
  tiers: [
    {key: "bronze", points: 300, rewardFcfa: 1000, reward: "1,000 FCFA airtime or data (MTN or Orange)"},
    {key: "silver", points: 1000, rewardFcfa: 3000, reward: "3,000 FCFA airtime or Mobile Money"},
    {key: "gold", points: 2500, rewardFcfa: 7500, reward: "7,500 FCFA Mobile Money"},
  ],
  topPrizesFcfa: [50000, 30000, 20000, 10000, 10000, 10000, 10000, 10000, 10000, 10000],
  lastProcessedDay: "",
};

/** Engaged people a post needs to count as a helpful contribution. */
export const HELPFUL_MIN_PEOPLE = 3;
/** An invited member counts after this many active days... */
export const INVITE_ACTIVE_DAYS = 3;
/** ...within this many days of signing up. */
export const INVITE_WINDOW_DAYS = 14;
/** Active days in a campaign week for the active-week points. */
export const ACTIVE_WEEK_DAYS = 3;
/** Members join from this age; under 18 they get airtime or data only. */
export const MIN_AGE = 15;

const DAY_MS = 86400000;
/** Douala is UTC+1 all year (no summer time). */
const DOUALA_OFFSET_MS = 3600000;

export type Checked<T> = {ok: true; value: T} | {ok: false; message: string};

const isDay = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

const whole = (value: unknown, min: number, max: number): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : null;

const line = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

/**
 * The calendar day in Douala for a moment.
 * @param {number} ms Milliseconds since 1970.
 * @return {string} YYYY-MM-DD.
 */
export function doualaDay(ms: number): string {
  return new Date(ms + DOUALA_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * When a Douala day starts.
 * @param {string} day YYYY-MM-DD.
 * @return {number} Milliseconds since 1970.
 */
export function dayStartMs(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) - DOUALA_OFFSET_MS;
}

/**
 * A day plus some days.
 * @param {string} day YYYY-MM-DD.
 * @param {number} days How many (may be negative).
 * @return {string} YYYY-MM-DD.
 */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Whole days from one day to another.
 * @param {string} from YYYY-MM-DD.
 * @param {string} to YYYY-MM-DD.
 * @return {number} to - from in days.
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * The campaign week of a day (0 = first), or -1 outside the campaign.
 * @param {RewardProgram} program The program.
 * @param {string} day YYYY-MM-DD.
 * @return {number} The week.
 */
export function campaignWeek(program: RewardProgram, day: string): number {
  if (day < program.startDate || day > program.endDate) return -1;
  return Math.floor(daysBetween(program.startDate, day) / 7);
}

/**
 * Whether a day is in the campaign and the program is switched on.
 * @param {RewardProgram} program The program.
 * @param {string} day YYYY-MM-DD.
 * @return {boolean} True when points are earned that day.
 */
export function isRunningOn(program: RewardProgram, day: string): boolean {
  return program.active && day >= program.startDate && day <= program.endDate;
}

/**
 * The stored program with the defaults filled in for anything missing or
 * wrong, so an old or partly edited document never breaks the job.
 * @param {Record<string, unknown> | undefined} stored rewardProgram/current.
 * @return {RewardProgram} The program.
 */
export function programFrom(stored: Record<string, unknown> | undefined): RewardProgram {
  const checked = checkProgram(stored ?? {}, true);
  return checked.ok ? checked.value : {...DEFAULT_PROGRAM};
}

/**
 * Checks a program an administrator saves (Admin → Rewards). With
 * `lenient`, a missing or wrong value takes the default instead of failing.
 * @param {Record<string, unknown>} input The program.
 * @param {boolean} lenient Fill gaps with defaults.
 * @return {Checked<RewardProgram>} The program, or what is wrong.
 */
export function checkProgram(input: Record<string, unknown>, lenient = false): Checked<RewardProgram> {
  const d = DEFAULT_PROGRAM;
  const fail = (message: string): Checked<RewardProgram> => ({ok: false, message});
  const pick = <T>(value: T | null, fallback: T, message: string): T | string =>
    value !== null ? value : (lenient ? fallback : message);

  const startDate = isDay(input.startDate) ? input.startDate : (lenient ? d.startDate : null);
  const endDate = isDay(input.endDate) ? input.endDate : (lenient ? d.endDate : null);
  if (!startDate || !endDate) return fail("Enter the first and last day of the campaign.");
  if (endDate < startDate) return fail("The last day must be after the first day.");
  if (daysBetween(startDate, endDate) > 365) return fail("A campaign lasts at most a year.");

  const name = line(input.name, 120) || (lenient ? d.name : "");
  if (!name) return fail("Enter the campaign's name.");

  const numbers: [keyof RewardProgram, number, number, string][] = [
    ["budgetFcfa", 0, 1000000000, "Enter the budget in FCFA."],
    ["minAccountAgeDays", 0, 90, "Account age must be 0 to 90 days."],
    ["examPassPercent", 1, 100, "The exam pass mark must be 1 to 100."],
  ];
  const values: Record<string, number> = {};
  for (const [key, min, max, message] of numbers) {
    const value = pick(whole(input[key], min, max), d[key] as number, message);
    if (typeof value === "string") return fail(value);
    values[key] = value;
  }

  const rawActions = (input.actions && typeof input.actions === "object" ? input.actions : {}) as
    Record<string, Record<string, unknown>>;
  const actions = {} as Record<RewardAction, ActionRule>;
  for (const key of REWARD_ACTIONS) {
    const raw = rawActions[key] ?? {};
    const fallback = d.actions[key];
    const points = pick(whole(raw.points, 0, 10000), fallback.points, "Points must be 0 to 10,000.");
    const cap = pick(whole(raw.cap, 0, 1000), fallback.cap, "A cap must be 0 to 1,000.");
    if (typeof points === "string") return fail(points);
    if (typeof cap === "string") return fail(cap);
    // How often an action can happen is fixed by how it is recorded, and
    // so is whether Zebron records it: only points and caps are edited.
    actions[key] = {points, cap, period: fallback.period, counted: fallback.counted};
  }

  const rawTiers = Array.isArray(input.tiers) ? input.tiers as Record<string, unknown>[] : [];
  const tiers: RewardTier[] = [];
  for (const fallback of d.tiers) {
    const raw = rawTiers.find((tier) => tier?.key === fallback.key) ?? {};
    const points = pick(whole(raw.points, 1, 1000000), fallback.points, "Tier points must be 1 to 1,000,000.");
    const rewardFcfa = pick(whole(raw.rewardFcfa, 0, 10000000), fallback.rewardFcfa, "Enter each tier's reward in FCFA.");
    if (typeof points === "string") return fail(points);
    if (typeof rewardFcfa === "string") return fail(rewardFcfa);
    const reward = line(raw.reward, 160) || (lenient ? fallback.reward : "");
    if (!reward) return fail("Describe each tier's reward.");
    tiers.push({key: fallback.key, points, rewardFcfa, reward});
  }
  if (!(tiers[0].points < tiers[1].points && tiers[1].points < tiers[2].points)) {
    if (!lenient) return fail("Bronze, Silver and Gold need increasing points.");
    tiers.splice(0, tiers.length, ...d.tiers);
  }

  let topPrizesFcfa = d.topPrizesFcfa;
  if (Array.isArray(input.topPrizesFcfa)) {
    const prizes = input.topPrizesFcfa.map((value) => whole(value, 0, 10000000));
    if (prizes.length > 10 || prizes.some((value) => value === null)) {
      if (!lenient) return fail("Enter up to 10 top prizes in FCFA.");
    } else {
      topPrizesFcfa = prizes as number[];
    }
  }

  return {
    ok: true,
    value: {
      active: input.active === true,
      name,
      country: "CM",
      startDate,
      endDate,
      budgetFcfa: values.budgetFcfa,
      minAccountAgeDays: values.minAccountAgeDays,
      examPassPercent: values.examPassPercent,
      actions,
      tiers,
      topPrizesFcfa,
      lastProcessedDay: isDay(input.lastProcessedDay) ? input.lastProcessedDay : "",
    },
  };
}

/**
 * A Cameroon mobile number in one form: +237 then 9 digits starting with 6.
 * Accepts spaces, dots, dashes, a leading 00237, +237 or 237.
 * @param {unknown} raw As typed.
 * @return {string | null} "+2376XXXXXXXX", or null when it is not one.
 */
export function cameroonMobile(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 12 && digits.startsWith("237")) digits = digits.slice(3);
  return /^6\d{8}$/.test(digits) ? `+237${digits}` : null;
}

/**
 * Whole years between a birth date and a day.
 * @param {string} birthDate YYYY-MM-DD.
 * @param {number} nowMs Now.
 * @return {number} Age in years.
 */
export function ageOn(birthDate: string, nowMs: number): number {
  const birth = new Date(`${birthDate}T00:00:00Z`);
  const now = new Date(nowMs);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) {
    age--;
  }
  return age;
}

export interface JoinDetails {
  payoutNumber: string;
  operator: "mtn" | "orange";
  birthDate: string;
  minor: boolean;
}

/**
 * Checks what a member gives to join: their Cameroon Mobile Money number,
 * its operator, their date of birth and that they accept the rules.
 * @param {Record<string, unknown>} input From the form.
 * @param {number} nowMs Now.
 * @return {Checked<JoinDetails>} The details, or what is wrong.
 */
export function checkJoin(input: Record<string, unknown>, nowMs: number): Checked<JoinDetails> {
  const payoutNumber = cameroonMobile(input.payoutNumber);
  if (!payoutNumber) {
    return {ok: false, message: "Enter a Cameroon mobile number: 9 digits starting with 6."};
  }
  const operator = input.operator;
  if (operator !== "mtn" && operator !== "orange") {
    return {ok: false, message: "Choose MTN or Orange."};
  }
  const birthDate = isDay(input.birthDate) ? input.birthDate : "";
  if (!birthDate || Date.parse(`${birthDate}T00:00:00Z`) >= nowMs || ageOn(birthDate, nowMs) > 110) {
    return {ok: false, message: "Enter your date of birth."};
  }
  const age = ageOn(birthDate, nowMs);
  if (age < MIN_AGE) {
    return {ok: false, message: `You must be at least ${MIN_AGE} to take part.`};
  }
  if (input.acceptRules !== true) {
    return {ok: false, message: "Accept the rules to take part."};
  }
  return {ok: true, value: {payoutNumber, operator, birthDate, minor: age < 18}};
}

/**
 * The highest tier reached, or null.
 * @param {number} points The member's points.
 * @param {RewardTier[]} tiers Bronze, Silver, Gold.
 * @return {RewardTier | null} The tier.
 */
export function tierFor(points: number, tiers: RewardTier[]): RewardTier | null {
  let reached: RewardTier | null = null;
  for (const tier of tiers) if (points >= tier.points) reached = tier;
  return reached;
}

/** What the job knows about one member on one day. */
export interface DayFacts {
  /** Posts (made the day before) that 3+ distinct people engaged with. */
  helpfulPosts: string[];
  /** Distinct people who opened the member's posts that day. */
  reachPeople: number;
  /** Courses completed that day. */
  courseIds: string[];
  /** Test Center exams passed that day. */
  quizIds: string[];
  /** Company pages that became listed that day, owned by the member. */
  companyPages: string[];
  /** Invited members who started counting that day. */
  invitesCounted: number;
}

export const NO_FACTS: DayFacts = {
  helpfulPosts: [], reachPeople: 0, courseIds: [], quizIds: [], companyPages: [], invitesCounted: 0,
};

/** The parts of rewardMembers/{uid} the job reads and writes. */
export interface MemberState {
  points: number;
  byAction: Partial<Record<RewardAction, number>>;
  /** How many times each "total"-capped action has counted. */
  counts: Partial<Record<RewardAction, number>>;
  courseIds: string[];
  quizIds: string[];
  weeksCounted: number[];
  activeDays: string[];
}

export interface DayResult {
  state: MemberState;
  /** Points per action earned that day (only those above 0). */
  earned: Partial<Record<RewardAction, number>>;
  total: number;
}

/**
 * One member's points for one day: applies the points and caps of the
 * program to the day's facts. Pure; the job runs it once per member and day.
 * @param {RewardProgram} program The program.
 * @param {string} day YYYY-MM-DD.
 * @param {MemberState} before The member before that day.
 * @param {DayFacts} facts What happened that day.
 * @return {DayResult} The member after that day and what was earned.
 */
export function scoreDay(
  program: RewardProgram,
  day: string,
  before: MemberState,
  facts: DayFacts,
): DayResult {
  const state: MemberState = {
    points: before.points,
    byAction: {...before.byAction},
    counts: {...before.counts},
    courseIds: [...before.courseIds],
    quizIds: [...before.quizIds],
    weeksCounted: [...before.weeksCounted],
    activeDays: [...before.activeDays],
  };
  const earned: Partial<Record<RewardAction, number>> = {};

  const add = (action: RewardAction, times: number) => {
    const rule = program.actions[action];
    if (!rule.counted || times <= 0 || rule.points <= 0) return;
    let allowed = Math.min(times, rule.cap);
    if (rule.period === "total") {
      const used = state.counts[action] ?? 0;
      allowed = Math.max(0, Math.min(allowed, rule.cap - used));
      if (allowed > 0) state.counts[action] = used + allowed;
    }
    if (allowed <= 0) return;
    const points = allowed * rule.points;
    earned[action] = (earned[action] ?? 0) + points;
    state.byAction[action] = (state.byAction[action] ?? 0) + points;
    state.points += points;
  };

  add("helpful", new Set(facts.helpfulPosts).size);
  add("reach", facts.reachPeople);

  // A course or exam counts once, however often it is completed or passed.
  const newCourses = [...new Set(facts.courseIds)].filter((id) => !state.courseIds.includes(id));
  const courseRoom = Math.max(0, program.actions.course.cap - (state.counts.course ?? 0));
  const coursesCounted = newCourses.slice(0, courseRoom);
  add("course", coursesCounted.length);
  if (program.actions.course.counted) state.courseIds.push(...coursesCounted);

  const newQuizzes = [...new Set(facts.quizIds)].filter((id) => !state.quizIds.includes(id));
  const examRoom = Math.max(0, program.actions.exam.cap - (state.counts.exam ?? 0));
  const examsCounted = newQuizzes.slice(0, examRoom);
  add("exam", examsCounted.length);
  if (program.actions.exam.counted) state.quizIds.push(...examsCounted);

  add("companyPage", new Set(facts.companyPages).size);
  add("invite", facts.invitesCounted);

  // Active week: on the last day of each campaign week (or the campaign's
  // last day), 3+ active days in that week.
  const week = campaignWeek(program, day);
  const weekEnds = week >= 0 && (daysBetween(program.startDate, day) % 7 === 6 || day === program.endDate);
  if (weekEnds && !state.weeksCounted.includes(week)) {
    const weekStart = addDays(program.startDate, week * 7);
    const active = new Set(state.activeDays.filter((d) => d >= weekStart && d <= day)).size;
    if (active >= ACTIVE_WEEK_DAYS) {
      const pointsBefore = state.points;
      add("activeWeek", 1);
      if (state.points > pointsBefore) state.weeksCounted.push(week);
    }
  }

  return {state, earned, total: state.points - before.points};
}

/**
 * Whether an invited member now counts for the person who invited them:
 * they joined the program (their own Mobile Money number), qualified, and
 * were active on 3 different days within 14 days of signing up.
 * @param {object} invitee The invited member.
 * @param {string} day The day being worked out (days after it are ignored).
 * @return {boolean} True when they count.
 */
export function inviteCounts(
  invitee: {enrolled: boolean; qualified: boolean; status: string; signupDay: string; activeDays: string[]},
  day: string,
): boolean {
  if (!invitee.enrolled || !invitee.qualified || invitee.status !== "active" || !invitee.signupDay) return false;
  const last = addDays(invitee.signupDay, INVITE_WINDOW_DAYS - 1);
  const days = new Set(invitee.activeDays.filter((d) => d >= invitee.signupDay && d <= last && d <= day));
  return days.size >= INVITE_ACTIVE_DAYS;
}

/**
 * Whether a member qualifies: account old enough and at least one real
 * action (a post, a connection, an item or service listed, a course or exam,
 * or any points-earning fact).
 * @param {number} accountAgeDays Days since the account was created.
 * @param {number} minDays The program's minimum.
 * @param {boolean} hasRealAction Whether they did something real.
 * @return {boolean} True when qualified.
 */
export function qualifies(accountAgeDays: number, minDays: number, hasRealAction: boolean): boolean {
  return accountAgeDays >= minDays && hasRealAction;
}

/**
 * The engaged people who count toward helpful contributions: distinct,
 * never the author, with accounts old enough, and each person counts for
 * the same author at most once a day, so the same few friends reacting to
 * every post do not add up (pairs and small rings are collapsed).
 * @param {{postId: string; authorId: string; people: string[]}[]} posts Posts with who engaged.
 * @param {(uid: string) => boolean} oldEnough Whether an account is old enough.
 * @return {Map<string, string[]>} Author → helpful post IDs.
 */
export function helpfulPostsByAuthor(
  posts: {postId: string; authorId: string; people: string[]}[],
  oldEnough: (uid: string) => boolean,
): Map<string, string[]> {
  const used = new Map<string, Set<string>>();
  const result = new Map<string, string[]>();
  const ordered = [...posts].sort((a, b) => a.postId.localeCompare(b.postId));
  for (const post of ordered) {
    const seen = used.get(post.authorId) ?? new Set<string>();
    const people = [...new Set(post.people)]
      .filter((uid) => uid !== post.authorId && !seen.has(uid) && oldEnough(uid));
    if (people.length < HELPFUL_MIN_PEOPLE) continue;
    // Only the people needed are spent, so a big post does not use up
    // everyone for the author's next post.
    people.sort().slice(0, HELPFUL_MIN_PEOPLE).forEach((uid) => seen.add(uid));
    used.set(post.authorId, seen);
    result.set(post.authorId, [...(result.get(post.authorId) ?? []), post.postId]);
  }
  return result;
}

/**
 * A short invitation code: 8 letters and digits people can read out
 * (no 0, O, 1, I or L).
 * @param {() => number} random A source of numbers in [0, 1).
 * @return {string} The code.
 */
export function newInviteCode(random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  return code;
}

/**
 * Whether an invitation code looks right.
 * @param {unknown} value The code.
 * @return {boolean} True when it can be one.
 */
export function isInviteCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-HJ-KMNP-Z2-9]{8}$/.test(value);
}
