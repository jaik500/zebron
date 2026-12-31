import { Injectable, inject } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { I18nService } from '../../core/i18n/i18n.service';
import { firebaseFunctions } from '../../core/services/firebase-config';
import { PastQuiz, QuizPoints, QuizState, QuizView, withoutStatus } from './quiz.model';

/**
 * The weekly quiz: one callable function for members and one for platform
 * administrators. Nothing is read from the database here.
 */
@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly i18n = inject(I18nService);

  /** fresh: the quiz was corrected a moment ago, so the server reads it again. */
  state(fresh = false): Promise<QuizState> {
    return this.member('state', { fresh });
  }
  async past(weekId: string): Promise<QuizView> {
    return (await this.member<{ quiz: QuizView }>('past', { weekId })).quiz;
  }
  async history(): Promise<PastQuiz[]> {
    return (await this.member<{ quizzes: PastQuiz[] }>('history')).quizzes;
  }
  points(): Promise<QuizPoints> {
    return this.member('points');
  }

  async member<T>(action: string, data: Record<string, unknown> = {}): Promise<T> {
    return (await httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'weeklyQuizAction')({ action, ...data })).data;
  }
  async admin<T = { saved: boolean }>(action: string, data: Record<string, unknown> = {}): Promise<T> {
    return (await httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'weeklyQuizAdminAction')({ action, ...data })).data;
  }

  /** The server's message in the reader's language with its number, or that the connection failed. */
  message(error: unknown): string {
    const failure = error as { message?: string; details?: { id?: string; problems?: string[] } } | null;
    const id = failure?.details?.id;
    if (!id) return this.i18n.t('Could not reach Zebron. Check your connection and try again.');
    const problems = failure?.details?.problems ?? [];
    return [`${this.i18n.t(withoutStatus(failure?.message ?? ''))} (${id})`, ...problems].join('\n');
  }

  /** What is still missing in a quiz, when the server says so. */
  problems(error: unknown): string[] {
    return (error as { details?: { problems?: string[] } } | null)?.details?.problems ?? [];
  }

  /** The number of a known refusal ("021"), or "". */
  code(error: unknown): string {
    return ((error as { details?: { id?: string } } | null)?.details?.id ?? '').replace('ZPLT-QUZ-', '');
  }
}
