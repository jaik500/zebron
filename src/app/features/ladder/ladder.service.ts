import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../core/services/firebase-config';
import { LadderHome, LadderRanking, LadderState } from './ladder.model';

/** Risk It or Keep It: one callable function for members, one for platform administrators. Nothing is read from the database here. */
@Injectable({ providedIn: 'root' })
export class LadderService {
  home(): Promise<LadderHome> {
    return this.member('home');
  }
  step(action: 'start' | 'answer' | 'risk' | 'keep', data: Record<string, unknown>): Promise<LadderState> {
    return this.member(action, data);
  }
  ranking(earlier: boolean): Promise<LadderRanking> {
    return this.member('ranking', { earlier });
  }
  async member<T>(action: string, data: Record<string, unknown> = {}): Promise<T> {
    return (await httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'ladderAction')({ action, ...data })).data;
  }
  async admin<T = { saved: boolean }>(action: string, data: Record<string, unknown> = {}): Promise<T> {
    return (await httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'ladderAdminAction')({ action, ...data })).data;
  }
}
