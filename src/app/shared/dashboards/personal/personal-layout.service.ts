import { Injectable } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../../core/services/firebase-config';
import { DashboardArea, PersonalLayouts, cleanLayouts, defaultLayouts, preferenceIdOf } from './personal-dashboard';

/**
 * Each person's dashboard layouts, per dashboard area: one small document
 * (users/{uid}/preferences/dashboards_<area>, owner only, firestore.rules)
 * read once per visit and written a second after the last change. Holds
 * layouts and options only, never numbers.
 */
@Injectable({ providedIn: 'root' })
export class PersonalLayoutService {
  private readonly cached = new Map<string, PersonalLayouts>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  async load(area: DashboardArea): Promise<PersonalLayouts> {
    const kept = this.cached.get(area.key);
    if (kept) return structuredClone(kept);
    const uid = firebaseAuth.currentUser?.uid;
    let layouts = defaultLayouts(area);
    if (uid) {
      try {
        const snapshot = await getDoc(doc(firestore, 'users', uid, 'preferences', preferenceIdOf(area)));
        if (snapshot.exists()) layouts = cleanLayouts(area, snapshot.data());
      } catch {
        // Offline or refused: start from the default layout.
      }
    }
    this.cached.set(area.key, layouts);
    return structuredClone(layouts);
  }

  /** Saves a second after the last change; resolves false when saving failed. */
  save(area: DashboardArea, layouts: PersonalLayouts): Promise<boolean> {
    this.cached.set(area.key, structuredClone(layouts));
    const pending = this.timers.get(area.key);
    if (pending) clearTimeout(pending);
    return new Promise((resolve) => {
      this.timers.set(
        area.key,
        setTimeout(async () => {
          this.timers.delete(area.key);
          const uid = firebaseAuth.currentUser?.uid;
          if (!uid) return resolve(false);
          try {
            await setDoc(doc(firestore, 'users', uid, 'preferences', preferenceIdOf(area)), {
              dashboards: layouts.dashboards,
              defaultId: layouts.defaultId,
              updatedAt: serverTimestamp(),
            });
            resolve(true);
          } catch {
            resolve(false);
          }
        }, 1000),
      );
    });
  }
}
