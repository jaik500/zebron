import { Text2 } from '../quiz/quiz.model';

/** Risk It or Keep It as the browser receives it (functions/src/ladder.ts). The right answer comes only once a question is over. */
export interface LadderQuestionView { subject: Text2; text: Text2; choices: Text2[]; endsAt: number }
export interface LadderAnswer { id: string; round: number; text: Text2; choices: Text2[]; answer: number; mine: number; right: boolean; why: Text2 }
export interface LadderGame {
  state: 'question' | 'choice' | 'over';
  end: '' | 'kept' | 'lost' | 'top';
  round: number;
  points: number;
  /** False for someone who has seen the questions in Admin. */
  ranked: boolean;
  question: LadderQuestionView | null;
  next: { subject: Text2; points: number } | null;
  last: LadderAnswer | null;
}
export interface LadderState {
  now: number;
  gamesLeft: number;
  today: string;
  week: { id: string; endsAt: number; points: number; days: { day: string; points: number }[] };
  game: LadderGame | null;
}
export interface LadderMe { nickname: string; neutral: number; nicknameChangeAt: number; ageOk: boolean | null }
export interface LadderHome extends LadderState { open: boolean; me: LadderMe }
export interface LadderPlace { place: number; line: string; nickname: string; neutral: number; points: number; me: boolean }
export interface LadderRanking { week: string; endsAt: number; places: LadderPlace[] }

export const ROUNDS = 8;
/** Points after each right answer: 200 to 25,600. */
export const STEPS = Array.from({ length: ROUNDS }, (_, index) => 200 * 2 ** index);
export const SECONDS = 30;
