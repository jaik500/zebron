import { Injectable } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../../../core/services/firebase-config';
import { InsightsLayouts, cleanLayouts, defaultLayouts } from './insights-widgets';

/** users/{uid}/preferences/{this}: the person's dashboards (owner only, firestore.rules). */
export const INSIGHTS_LAYOUT_DOC = 'insightsDashboards';

/**
 * Each person's Management dashboard layouts: one small document read once
 * per visit to the page and written a second after the last change. Holds
 * layouts and options only, never numbers.
 */
@Injectable({ providedIn: 'root' })
export class InsightsLayoutService {
  private cached: InsightsLayouts | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  async load(): Promise<InsightsLayouts> {
    if (this.cached) return structuredClone(this.cached);
    const uid = firebaseAuth.currentUser?.uid;
    let layouts = defaultLayouts();
    if (uid) {
      try {
        const snapshot = await getDoc(doc(firestore, 'users', uid, 'preferences', INSIGHTS_LAYOUT_DOC));
        if (snapshot.exists()) layouts = cleanLayouts(snapshot.data());
      } catch {
        // Offline or refused: start from the default layout.
      }
    }
    this.cached = layouts;
    return structuredClone(layouts);
  }

  /** Saves a second after the last change; resolves false when saving failed. */
  save(layouts: InsightsLayouts): Promise<boolean> {
    this.cached = structuredClone(layouts);
    if (this.timer) clearTimeout(this.timer);
    return new Promise((resolve) => {
      this.timer = setTimeout(async () => {
        this.timer = null;
        const uid = firebaseAuth.currentUser?.uid;
        if (!uid) return resolve(false);
        try {
          await setDoc(doc(firestore, 'users', uid, 'preferences', INSIGHTS_LAYOUT_DOC), {
            dashboards: layouts.dashboards,
            defaultId: layouts.defaultId,
            updatedAt: serverTimestamp(),
          });
          resolve(true);
        } catch {
          resolve(false);
        }
      }, 1000);
    });
  }
}
