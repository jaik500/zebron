import { Injectable, PLATFORM_ID, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { AuthService } from '../../core/services/auth.service';
import { firebaseFunctions, firestore } from '../../core/services/firebase-config';
import {
  LedgerDay,
  REF_STORAGE_KEY,
  RewardMember,
  RewardProgram,
  TRACK_STORAGE_KEY,
  doualaDay,
  readMember,
  readProgram,
} from './rewards.model';

/** The program is kept this long during a visit. */
const PROGRAM_CACHE_MS = 5 * 60 * 1000;
/** An invitation link is remembered this long before sign-up. */
const REF_KEEP_MS = 3 * 24 * 60 * 60 * 1000;

export interface JoinInput {
  payoutNumber: string;
  operator: 'mtn' | 'orange';
  birthDate: string;
  acceptRules: boolean;
}

/**
 * RondConnect rewards: reads the program and the member's record, and calls
 * rewardsAction / rewardsAdminAction (functions/src/rewards.ts). Points are
 * never written from here.
 *
 * Injected in app.ts, so on every page it remembers an invitation link (?ref=), sends
 * it once after sign-up, and marks one active day a day for members in the
 * program, one call and no read.
 */
@Injectable({ providedIn: 'root' })
export class RewardsService {
  private readonly auth = inject(AuthService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private programCache: { program: RewardProgram; at: number } | null = null;

  /** The signed-in member's record once read this visit (null: not in the program). */
  readonly member = signal<RewardMember | null | undefined>(undefined);

  constructor() {
    if (!this.browser) return;
    this.rememberRef(location.search);
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.afterSignIn(uid));
    });
  }

  /** Keeps ?ref=CODE from an invitation link until the person signs up. */
  rememberRef(search: string): void {
    if (!this.browser) return;
    const code = new URLSearchParams(search).get('ref');
    if (!code || !/^[A-Z2-9]{8}$/.test(code)) return;
    try {
      localStorage.setItem(REF_STORAGE_KEY, JSON.stringify({ code, at: Date.now() }));
    } catch {
      /* private mode */
    }
  }

  private async afterSignIn(uid: string): Promise<void> {
    try {
      const raw = localStorage.getItem(REF_STORAGE_KEY);
      if (raw) {
        localStorage.removeItem(REF_STORAGE_KEY);
        const { code, at } = JSON.parse(raw) as { code: string; at: number };
        if (Date.now() - at < REF_KEEP_MS) {
          const result = await this.call<{ attached: boolean }>('rewardsAction', { action: 'attachInvite', code });
          if (result.attached) this.track(uid);
        }
      }
      const tracked = JSON.parse(localStorage.getItem(TRACK_STORAGE_KEY) ?? 'null') as { uid: string; day: string } | null;
      const today = doualaDay(Date.now());
      if (tracked?.uid === uid && tracked.day !== today) {
        localStorage.setItem(TRACK_STORAGE_KEY, JSON.stringify({ uid, day: today }));
        await this.call('rewardsAction', { action: 'activeDay' });
      }
    } catch (error) {
      console.warn('[Rewards] could not record activity', error);
    }
  }

  /** From now on this device marks the member's active days. True when it was not yet. */
  track(uid: string, markedToday = true): boolean {
    try {
      const current = JSON.parse(localStorage.getItem(TRACK_STORAGE_KEY) ?? 'null') as { uid: string; day: string } | null;
      if (current?.uid === uid) return false;
      localStorage.setItem(TRACK_STORAGE_KEY, JSON.stringify({ uid, day: markedToday ? doualaDay(Date.now()) : '' }));
      return true;
    } catch {
      return false;
    }
  }

  async program(fresh = false): Promise<RewardProgram | null> {
    if (!fresh && this.programCache && Date.now() - this.programCache.at < PROGRAM_CACHE_MS) return this.programCache.program;
    const snap = await getDoc(doc(firestore, 'rewardProgram', 'current'));
    const program = snap.exists() ? readProgram(snap.data()) : null;
    if (program) this.programCache = { program, at: Date.now() };
    return program;
  }

  async loadMember(uid: string): Promise<RewardMember | null> {
    const snap = await getDoc(doc(firestore, 'rewardMembers', uid));
    const member = readMember(uid, snap.exists() ? snap.data() : undefined);
    this.member.set(member);
    if (member && this.track(uid, false)) void this.afterSignIn(uid);
    return member;
  }

  async ledger(uid: string): Promise<LedgerDay[]> {
    const snap = await getDocs(query(collection(firestore, 'rewardMembers', uid, 'ledger'), orderBy('day', 'desc'), limit(14)));
    return snap.docs.map((d) => {
      const data = d.data();
      return { day: d.id, points: typeof data['points'] === 'number' ? data['points'] : 0, items: data['items'] ?? {} };
    });
  }

  async join(input: JoinInput): Promise<string> {
    const result = await this.call<{ inviteCode: string }>('rewardsAction', { action: 'join', ...input });
    return result.inviteCode;
  }

  // Admin → Rewards (platform admins; the rules and the function check it).

  async members(): Promise<RewardMember[]> {
    const snap = await getDocs(query(collection(firestore, 'rewardMembers'), where('enrolled', '==', true), orderBy('points', 'desc'), limit(500)));
    return snap.docs.map((d) => readMember(d.id, d.data())).filter((m): m is RewardMember => !!m);
  }

  async admin<T = { saved: boolean }>(data: Record<string, unknown>): Promise<T> {
    this.programCache = null;
    return this.call<T>('rewardsAdminAction', data);
  }

  private async call<T>(name: string, data: Record<string, unknown>): Promise<T> {
    const fn = httpsCallable<Record<string, unknown>, T>(firebaseFunctions, name);
    return (await fn(data)).data;
  }
}
