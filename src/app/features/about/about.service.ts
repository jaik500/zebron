import { Injectable, inject } from '@angular/core';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getBlob, ref } from 'firebase/storage';

import { I18nService } from '../../core/i18n/i18n.service';
import { firebaseAuth, firebaseFunctions, firestore } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';
import { View } from './about-model';

type Data = Record<string, unknown>;

/** A refusal in the person's language, ending in its error ID (ZEB-PLT-ERR-001). */
export class AboutFailure extends Error {
  constructor(message: string, readonly id = '') {
    super(message);
  }
}

/**
 * Data of the About page (ZEB-PLT-ARC-008). Staff read one document; every
 * change goes through the callable aboutPageAction. A plain member with a
 * role in EduCore reads through the function: the rules cannot see that role.
 */
@Injectable({ providedIn: 'root' })
export class AboutService {
  private readonly i18n = inject(I18nService);
  /** Photos already opened, by file: their names never change. */
  private readonly photos = new Map<string, Promise<string>>();
  /** This person changed the page since EduCore last read its copy of the motto and rules. */
  changed = false;

  async read(organizationId: string): Promise<View | null> {
    if (!(await this.direct(organizationId))) return (await this.call<{ view: View | null }>(organizationId, 'read')).view;
    const page = await getDoc(doc(firestore, 'organizations', organizationId, 'aboutViews', 'staff'));
    return page.exists() ? (page.data() as View) : null;
  }

  /** Whether the rules let this person read for themselves. */
  private async direct(organizationId: string): Promise<boolean> {
    const token = await firebaseAuth.currentUser?.getIdTokenResult();
    return ((token?.claims['zorg'] ?? {}) as Record<string, string>)[organizationId] !== 'org_member';
  }

  photo(organizationId: string, file: string): Promise<string> {
    const key = `${organizationId}/${file}`;
    let opened = this.photos.get(key);
    if (!opened) {
      opened = this.direct(organizationId).then((direct) => direct
        ? getBlob(ref(firebaseStorage, `organizations/${organizationId}/about/staff/${file}`)).then((blob) => URL.createObjectURL(blob))
        : this.call<{ photo: string }>(organizationId, 'photo', { file }).then((answer) => answer.photo));
      this.photos.set(key, opened);
      opened.catch(() => this.photos.delete(key));
    }
    return opened;
  }

  async call<T>(organizationId: string, op: string, data: Data = {}): Promise<T> {
    try {
      const answer = (await httpsCallable<Data, T>(firebaseFunctions, 'aboutPageAction')({ organizationId, op, ...data })).data;
      if (!['load', 'read', 'photo', 'versions', 'people', 'addPhoto'].includes(op)) this.changed = true;
      return answer;
    } catch (error) {
      const { code, details } = (error ?? {}) as { code?: string; details?: { id?: string; template?: string; params?: Record<string, string | number> } };
      if (details?.id && details.template) throw new AboutFailure(`${this.i18n.t(details.template, details.params ?? {})} (${details.id})`, details.id);
      if (code === 'functions/permission-denied') throw new AboutFailure(this.i18n.t('This page is for the staff of the organization.'));
      throw new AboutFailure(this.i18n.t('Zebron could not be reached. Check your connection and try again.'));
    }
  }

  explain(error: unknown): string {
    return error instanceof AboutFailure ? error.message : this.i18n.t('Zebron could not be reached. Check your connection and try again.');
  }
}
