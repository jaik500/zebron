import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { AuthService } from '../../../core/services/auth.service';
import { firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { Recommendation, RecommendationAction, Relationship, readRecommendation } from '../models/recommendations';
import { CommunityUserService } from './community-user.service';

/** Written recommendations on a profile (models/recommendations.ts). */
@Injectable({ providedIn: 'root' })
export class RecommendationService {
  private readonly auth = inject(AuthService);
  private readonly users = inject(CommunityUserService);

  /**
   * The recommendations the viewer may see on this profile: all of them on
   * their own profile, else the shown ones (Restricted Network applied).
   */
  async list(userId: string, own: boolean): Promise<Recommendation[]> {
    const ref = collection(firestore, 'communityProfiles', userId, 'recommendations');
    const snapshot = await getDocs(own ? ref : query(ref, where('status', '==', 'shown')));
    const list = snapshot.docs.map((d) => readRecommendation(d.id, d.data()));
    if (own) return list;
    const unreachable = await this.users.unreachableIds(list.map((r) => r.authorId)).catch(() => new Set<string>());
    return list.filter((r) => !unreachable.has(r.authorId));
  }

  /** The one the signed-in member wrote for this member, whatever its status. */
  async mine(userId: string): Promise<Recommendation | null> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid || uid === userId) return null;
    const snapshot = await getDoc(doc(firestore, 'communityProfiles', userId, 'recommendations', uid));
    return snapshot.exists() ? readRecommendation(snapshot.id, snapshot.data()) : null;
  }

  async write(userId: string, relationship: Relationship, text: string): Promise<void> {
    await this.call({ action: 'write', userId, relationship, text });
  }

  /** accept, hide, show (the member) or delete (the member or the author). */
  async decide(action: Exclude<RecommendationAction, 'write'>, userId: string, authorId: string): Promise<void> {
    await this.call({ action, userId, authorId });
  }

  private async call(data: Record<string, string>): Promise<void> {
    await httpsCallable(firebaseFunctions, 'recommendationAction')(data);
  }
}
