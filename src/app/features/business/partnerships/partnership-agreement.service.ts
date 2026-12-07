import { Injectable } from '@angular/core';

import { httpsCallable } from 'firebase/functions';
import { getBlob, getStorage, ref, uploadBytes } from 'firebase/storage';

import { firebaseFunctions } from '../../../core/services/firebase-config';

import { PartnershipAgreement, PartnershipAgreementInput } from './partnership-agreement.model';

/** A platform administrator who can be named on a restricted agreement. */
export interface PartnershipAdministrator {
  uid: string;
  name: string;
  email: string;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;

/**
 * Executed partnership agreements and their signed files.
 *
 * partnershipAgreements has no Firestore rules (server only): every read
 * and write goes through the callables in functions/src/partnerships.ts,
 * which allow platform administrators and, for a restricted agreement,
 * only those named in accessUids. The signed file is uploaded straight to
 * Storage (storage.rules reads the record), then linked by a callable.
 */
@Injectable({ providedIn: 'root' })
export class PartnershipAgreementService {
  private readonly storage = getStorage();

  private call<T>(name: string, data: unknown = {}): Promise<T> {
    return httpsCallable<unknown, T>(firebaseFunctions, name)(data).then((result) => result.data);
  }

  async list(): Promise<PartnershipAgreement[]> {
    const { agreements } = await this.call<{ agreements: PartnershipAgreement[] }>('listPartnershipAgreements');
    return agreements;
  }

  /** Creates (existing null) or updates the record. Returns its id. */
  async save(input: PartnershipAgreementInput, existing: PartnershipAgreement | null): Promise<string> {
    const { id } = await this.call<{ id: string }>('savePartnershipAgreement', {
      id: existing?.id ?? null,
      agreement: input,
    });
    return id;
  }

  /** Uploads the signed file into the agreement's folder, then links it to the record. */
  async attachSignedFile(agreementId: string, file: File): Promise<void> {
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      throw new Error('The signed file must be between 1 byte and 25 MB.');
    }
    const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
    const storagePath = `partnership-agreements/${agreementId}/${Date.now()}-${safeName}`;
    const mimeType = file.type || 'application/pdf';
    await uploadBytes(ref(this.storage, storagePath), file, { contentType: mimeType });
    await this.call('setPartnershipAgreementFile', {
      id: agreementId,
      storagePath,
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
    });
  }

  /** The signed file, read through the Storage rules (no public link is stored). */
  async downloadSignedFile(agreement: PartnershipAgreement): Promise<Blob> {
    if (!agreement.storagePath) throw new Error('No signed file yet.');
    return getBlob(ref(this.storage, agreement.storagePath));
  }

  /** Deletes the record and every file in its folder. */
  async delete(agreement: PartnershipAgreement): Promise<void> {
    await this.call('deletePartnershipAgreement', { id: agreement.id });
  }

  /** Platform administrators, for naming who may see a restricted agreement. */
  async listAdministrators(): Promise<PartnershipAdministrator[]> {
    const { administrators } = await this.call<{ administrators: PartnershipAdministrator[] }>(
      'listPartnershipAdministrators',
    );
    return administrators;
  }
}
