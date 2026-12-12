import { Injectable, inject } from '@angular/core';
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';

import { firestore } from '../../../core/services/firebase-config';
import { AuthService } from '../../../core/services/auth.service';
import { SkillEndorsement, readSkillEndorsement } from '../models/skill-endorsements';
import { CommunityUserService } from './community-user.service';

/** Skill endorsements on a member's profile (network plan 1e). */
@Injectable({ providedIn: 'root' })
export class SkillEndorsementService {
  private readonly auth = inject(AuthService);
  private readonly users = inject(CommunityUserService);

  /** Everyone's endorsements of this member (Restricted Network applied). */
  async list(userId: string): Promise<SkillEndorsement[]> {
    const snapshot = await getDocs(collection(firestore, 'communityProfiles', userId, 'endorsements'));
    const endorsements = snapshot.docs.map((d) => readSkillEndorsement(d.id, d.data()));
    const unreachable = await this.users.unreachableIds(endorsements.map((e) => e.endorserId)).catch(() => new Set<string>());
    return endorsements.filter((e) => !unreachable.has(e.endorserId));
  }

  /** Saves the signed-in member's endorsed skills for this member (none: removed). */
  async save(userId: string, skills: string[]): Promise<void> {
    const me = this.auth.user();
    if (!me?.id || me.id === userId) return;
    const ref = doc(firestore, 'communityProfiles', userId, 'endorsements', me.id);
    if (!skills.length) {
      await deleteDoc(ref);
      return;
    }
    await setDoc(ref, {
      skills,
      displayName: (me.displayName || 'Member').slice(0, 120),
      photoUrl: (me.photoUrl ?? '').slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  }
}
