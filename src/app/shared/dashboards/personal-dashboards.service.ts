import { Injectable, inject } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../core/services/firebase-config';
import { PersonalArea, PersonalLayouts, cleanLayouts, defaultLayouts, preferenceIdOf } from './personal-dashboards';
import { DashboardWidgetRegistry } from './widget.registry';

/**
 * Each person's dashboards in a personal dashboard area: one small document
 * (users/{uid}/preferences/dashboards_<area>, owner only, firestore.rules),
 * read once per visit and written when the person saves or changes the
 * default. Holds layouts and settings only, never numbers.
 */
@Injectable({ providedIn: 'root' })
export class PersonalDashboardsService {
  private readonly widgets = inject(DashboardWidgetRegistry);
  private readonly cached = new Map<string, PersonalLayouts>();

  async load(area: PersonalArea): Promise<PersonalLayouts> {
    const kept = this.cached.get(area.key);
    if (kept) return structuredClone(kept);
    const uid = firebaseAuth.currentUser?.uid;
    let layouts = defaultLayouts(area);
    if (uid) {
      try {
        const snapshot = await getDoc(doc(firestore, 'users', uid, 'preferences', preferenceIdOf(area)));
        if (snapshot.exists()) layouts = cleanLayouts(area, snapshot.data(), (type) => this.known(area, type));
      } catch {
        // Offline or refused: start from the default layout.
      }
    }
    this.cached.set(area.key, layouts);
    return structuredClone(layouts);
  }

  /** Saves the person's layouts; throws when it fails. */
  async save(area: PersonalArea, layouts: PersonalLayouts): Promise<void> {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Sign in to save.');
    // JSON drops undefined values, which Firestore refuses.
    const dashboards = JSON.parse(JSON.stringify(layouts.dashboards)) as PersonalLayouts['dashboards'];
    await setDoc(doc(firestore, 'users', uid, 'preferences', preferenceIdOf(area)), { dashboards, defaultId: layouts.defaultId, updatedAt: serverTimestamp() });
    this.cached.set(area.key, structuredClone(layouts));
  }

  /** The registered widget, if it was made for this area (widgets for every app are not offered on personal dashboards). */
  private known(area: PersonalArea, type: string) {
    const definition = this.widgets.get(type);
    return definition && definition.apps.includes(area.key) ? definition : undefined;
  }
}
