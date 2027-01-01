import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, getBlob, ref, uploadBytes } from 'firebase/storage';
import { firebaseFunctions } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';

/**
 * Employee records (ZEB-PLT-ARC-004, phase 1), all through the employeeAction
 * callable (functions/src/employees.ts): browsers never read the records
 * directly, so pay stays with owners and administrators.
 *
 * Phase 2: documents (files in Storage under
 * organizations/{org}/employees/{employee}/documents/{type}/, opened with
 * getBlob so storage.rules decide), the onboarding checklist and its
 * template, and the employee's own view (My employment).
 */

export type EmployeeType = 'employee' | 'contractor' | 'intern' | 'volunteer';
export type EmployeeStatus = 'onboarding' | 'active' | 'ended';

export const EMPLOYEE_TYPE_LABELS: Record<EmployeeType, string> = {
  employee: 'Employee',
  contractor: 'Independent contractor',
  intern: 'Intern',
  volunteer: 'Volunteer',
};

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  onboarding: 'Starting soon',
  active: 'Active',
  ended: 'Ended',
};

export interface EmployeePay {
  amount: number;
  currency: 'XAF' | 'USD';
  period: 'hour' | 'month' | 'year';
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  jobTitle: string;
  type: EmployeeType;
  startDate: number;
  endDate: number | null;
  endReason: string;
  status: EmployeeStatus;
  manager: string;
  /** Undefined for managers (not shown to them). */
  pay?: EmployeePay | null;
  applicationId: string | null;
  jobTitleApplied: string;
  checklist: ChecklistItem[];
  progress: { done: number; total: number };
  createdAt: number | null;
  updatedAt: number | null;
}

export type EmployeeDocumentType = 'contract' | 'id' | 'pay' | 'certificate' | 'other';

export const EMPLOYEE_DOCUMENT_TYPE_LABELS: Record<EmployeeDocumentType, string> = {
  contract: 'Contract',
  id: 'ID document',
  pay: 'Pay document',
  certificate: 'Certificate or diploma',
  other: 'Other',
};

/** Pay and ID documents: owners and administrators only. */
export const RESTRICTED_DOCUMENT_TYPES: readonly EmployeeDocumentType[] = ['id', 'pay'];

/** Keep in step with storage.rules and functions/src/employees-core.ts. */
export const MAX_EMPLOYEE_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const EMPLOYEE_DOCUMENT_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export interface EmployeeDocument {
  id: string;
  type: EmployeeDocumentType;
  name: string;
  fileName: string;
  date: number | null;
  expiresAt: number | null;
  storagePath: string;
  size: number;
  contentType: string;
  uploadedByName: string;
  uploadedAt: number | null;
}

export interface OnboardingStep {
  id: string;
  text: string;
  /** The employee ticks it on My employment. */
  byEmployee: boolean;
}

export interface ChecklistItem extends OnboardingStep {
  done: boolean;
  doneBy: string | null;
  doneByName: string;
  doneAt: number | null;
  /** A step Zebron ticks itself. */
  auto?: 'account' | 'training' | null;
}

/** One record as the employee sees it (My employment): no pay. */
export interface MyEmploymentRecord {
  organizationId: string;
  employeeId: string;
  organizationName: string;
  jobTitle: string;
  type: EmployeeType;
  startDate: number;
  endDate: number | null;
  status: EmployeeStatus;
  manager: string;
  checklist: ChecklistItem[];
  documents: EmployeeDocument[];
}

export interface EmployeeInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  jobTitle: string;
  type: EmployeeType;
  startDate: number;
  manager: string;
  pay?: EmployeePay | null;
}

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private call<T>(data: Record<string, unknown>): Promise<T> {
    return httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'employeeAction')(data).then((result) => result.data);
  }

  list(organizationId: string): Promise<{ employees: Employee[]; canSeePay: boolean; canEnd: boolean; hasCourses?: boolean }> {
    return this.call({ action: 'list', organizationId });
  }

  /** By hand (organizationId) or from a Hired application (applicationId; the organization follows from the job). */
  create(employee: EmployeeInput, target: { organizationId?: string; applicationId?: string }): Promise<{ employeeId: string; organizationId: string }> {
    return this.call({ action: 'create', employee, ...target });
  }

  update(organizationId: string, employeeId: string, employee: EmployeeInput): Promise<{ employee: Employee }> {
    return this.call({ action: 'update', organizationId, employeeId, employee });
  }

  end(organizationId: string, employeeId: string, endDate: number, endReason: string): Promise<{ ok: true; assetsToReturn?: number }> {
    return this.call({ action: 'end', organizationId, employeeId, endDate, endReason });
  }

  reopen(organizationId: string, employeeId: string): Promise<{ ok: true }> {
    return this.call({ action: 'reopen', organizationId, employeeId });
  }

  // Onboarding checklist

  template(organizationId: string): Promise<{ steps: OnboardingStep[]; isDefault: boolean }> {
    return this.call({ action: 'template', organizationId });
  }

  saveTemplate(organizationId: string, steps: OnboardingStep[]): Promise<{ steps: OnboardingStep[]; isDefault: boolean }> {
    return this.call({ action: 'saveTemplate', organizationId, steps });
  }

  tick(organizationId: string, employeeId: string, stepId: string, done: boolean): Promise<{ checklist: ChecklistItem[] }> {
    return this.call({ action: 'tick', organizationId, employeeId, stepId, done });
  }

  applyTemplate(organizationId: string, employeeId: string): Promise<{ checklist: ChecklistItem[] }> {
    return this.call({ action: 'applyTemplate', organizationId, employeeId });
  }

  // Documents

  documents(organizationId: string, employeeId: string): Promise<{ documents: EmployeeDocument[]; canManage: boolean }> {
    return this.call({ action: 'documents', organizationId, employeeId });
  }

  /**
   * Uploads the file, then records it (employeeAction 'addDocument' checks
   * it again). With replacesId the old document and file are removed.
   * The file is removed again if recording fails.
   */
  async addDocument(
    organizationId: string,
    employeeId: string,
    file: File,
    details: { type: EmployeeDocumentType; name: string; date: number; expiresAt: number | null },
    replacesId?: string,
  ): Promise<{ document: EmployeeDocument }> {
    const extension = (/\.([a-z0-9]{1,5})$/i.exec(file.name)?.[1] ?? 'pdf').toLowerCase();
    const storagePath = `organizations/${organizationId}/employees/${employeeId}/documents/${details.type}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const fileRef = ref(firebaseStorage, storagePath);
    await uploadBytes(fileRef, file, { contentType: file.type, contentDisposition: 'inline' });
    try {
      return await this.call({
        action: 'addDocument',
        organizationId,
        employeeId,
        replacesId: replacesId ?? null,
        document: { ...details, storagePath, fileName: file.name.slice(0, 200) },
      });
    } catch (error) {
      await deleteObject(fileRef).catch(() => undefined);
      throw error;
    }
  }

  removeDocument(organizationId: string, employeeId: string, documentId: string): Promise<{ ok: true }> {
    return this.call({ action: 'removeDocument', organizationId, employeeId, documentId });
  }

  /** The file, read through storage.rules. */
  fileBlob(document: EmployeeDocument): Promise<Blob> {
    return getBlob(ref(firebaseStorage, document.storagePath));
  }

  // The employee's own view

  mine(): Promise<{ records: MyEmploymentRecord[] }> {
    return this.call({ action: 'mine' });
  }

  tickMine(organizationId: string, employeeId: string, stepId: string, done: boolean): Promise<{ checklist: ChecklistItem[] }> {
    return this.call({ action: 'tickMine', organizationId, employeeId, stepId, done });
  }
}

/** A problem with a chosen file before upload, or null. */
export function employeeFileProblem(file: { size: number; type: string }): string | null {
  if (!EMPLOYEE_DOCUMENT_CONTENT_TYPES.includes(file.type)) return 'Choose a PDF or a picture (JPEG, PNG or WebP) (ZPLT-EMP-002).';
  if (file.size <= 0 || file.size > MAX_EMPLOYEE_DOCUMENT_BYTES) return 'This file is larger than 10 MB (ZPLT-EMP-002).';
  return null;
}

/** Opens or saves a file read as a Blob. */
export function openBlob(blob: Blob, fileName: string, download: boolean): void {
  const url = URL.createObjectURL(blob);
  if (download) {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'document';
    link.click();
  } else {
    window.open(url, '_blank', 'noopener');
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** 'YYYY-MM-DD' (local) for a date input. */
export function dateInputValue(millis: number | null): string {
  if (!millis) return '';
  const d = new Date(millis);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Local midnight of a 'YYYY-MM-DD' value, or NaN. */
export function dateInputMillis(value: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : NaN;
}
