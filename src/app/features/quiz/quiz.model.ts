/**
 * The quizzes as the browser receives them (functions/src/weekly-quiz.ts).
 * Right answers are only in a quiz that has closed.
 */
export interface Text2 { en: string; fr: string }
export type QuizPhase = 'draft' | 'soon' | 'open' | 'counting' | 'checking' | 'picking' | 'done' | 'cancelled';
export type NoPick = '' | 'young' | 'abroad' | 'staff';

export interface QuizWinner {
  number: number;
  how: 'pick' | 'draw';
  nickname?: string;
  neutral?: number;
  former?: boolean;
  cancelled?: boolean;
}

/** "weekly": the Quiz of the Week, with a streak. "other": a quiz with its own title, sometimes with a sponsor. */
export type QuizKind = 'weekly' | 'other';
export interface QuizSponsor { name: string; url: string; logo: string }

/** One line of the Quizzes page. */
export interface QuizCard {
  weekId: string;
  kind: QuizKind;
  title: Text2;
  sponsor: QuizSponsor | null;
  phase: QuizPhase;
  opensAt: number;
  closesAt: number;
  endsAt: number;
  total: number;
  pass: number;
  answered: boolean;
  /** Only when the answers are counted and this person took part. */
  score: number | null;
  mayPick: boolean;
}
/** ladder: Risk It or Keep It is open too. */
export interface QuizLists { now: number; open: QuizCard[]; soon: QuizCard[]; finished: QuizCard[]; ladder?: boolean }

/** The title in the reader's language; empty for the Quiz of the Week. */
export const quizTitle = (quiz: { kind: QuizKind; title: Text2 }, language: string): string =>
  quiz.kind === 'weekly' ? '' : language === 'fr' ? quiz.title.fr : quiz.title.en;

export interface QuizView {
  weekId: string;
  kind: QuizKind;
  title: Text2;
  sponsor: QuizSponsor | null;
  phase: QuizPhase;
  opensAt: number;
  closesAt: number;
  picksOpenAt: number;
  endsAt: number;
  prizes: { numbers: number; points: number; unpicked: 'draw' | 'next' | 'none' } | null;
  fingerprint: string;
  /** Questions, and right answers needed for the badge. */
  total: number;
  pass: number;
  /** Goes up when the questions are corrected; sent back with the answers. */
  version: number;
  answered: boolean;
  answeredAt: number;
  questions?: { position: number; text: Text2; choices: Text2[] }[];
  ask?: { age: boolean; country: boolean };
  took?: number;
  perfect?: number;
  score?: number | null;
  noPick?: NoPick;
  review?: { text: Text2; choices: Text2[]; answer: number; explanation: Text2; mine: number; withdrawn: boolean }[];
  pick?: { numbers: number; winning: number; taken: number[]; number: number; won: boolean };
  outcome?: {
    numbers: number;
    winningNumbers: number[];
    picked: number;
    winners: QuizWinner[];
    toNext: number;
    seed: string;
    list: string;
    number: number;
    won: boolean;
    wonDraw: boolean;
    redeemed: number;
  };
}

export interface QuizMe {
  nickname: string;
  neutral: number;
  nicknameChangeAt: number;
  details: boolean;
  birthDateGiven: boolean;
  payoutEnding: string;
  operator: string;
  ageOk: boolean | null;
  badges: number;
  streak: number;
  bestStreak: number;
  balance: number;
  asked: number;
}

export interface QuizState { now: number; quiz: QuizView | null; next: { opensAt: number } | null; me: QuizMe; ladder?: boolean }
/** What the Quiz button opens: one quiz, or the list when there are several to play. */
export type QuizHome = QuizState | { quizzes: QuizLists; ladder?: boolean };

export interface PastQuiz {
  weekId: string;
  closesAt: number;
  took: number;
  perfect: number;
  points: number;
  winningNumbers: number[];
  winners: QuizWinner[];
}

export interface PrizeRecord {
  id: string;
  type: 'win' | 'ask' | 'cancel' | 'giveUp';
  points: number;
  at: number;
  state: '' | 'asked' | 'paid' | 'refused';
  reason: string;
  number: number;
}

export interface QuizPoints { me: QuizMe; quizOn: boolean; minRedeem: number; frozen: boolean; minor: boolean; records: PrizeRecord[] }

/** What a line of the prize points says, in English (the t pipe has the French). */
export function recordLabel(record: Pick<PrizeRecord, 'type' | 'state'>): string {
  switch (record.type) {
    case 'win': return 'Won in the Quiz of the Week';
    case 'cancel': return 'Win cancelled';
    case 'giveUp': return 'Points given up';
    default: return record.state === 'paid' ? 'Redeemed: paid' : record.state === 'refused' ? 'Request refused: the points came back' : 'Redeem request, waiting for payment';
  }
}

/** Time left in words the t pipe knows: days and hours, or hours and minutes. */
export function timeLeft(ms: number): { text: string; params: Record<string, number> } {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return { text: '{d} d {h} h left', params: { d: Math.floor(hours / 24), h: hours % 24 } };
  if (hours) return { text: '{h} h {m} min left', params: { h: hours, m: minutes % 60 } };
  return minutes ? { text: '{m} min left', params: { m: minutes } } : { text: 'Less than a minute left', params: {} };
}

/** Firebase ends a refusal with its HTTP status (" [409]"). Without it the text is found in French. */
export function withoutStatus(message: string): string {
  return message.replace(/\s*\[\d{3}\]$/, '');
}
