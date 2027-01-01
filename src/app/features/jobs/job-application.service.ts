import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { OfferEmailOptions, OfferLetter } from './review/offer-letter-template';
import { ref, uploadBytesResumable } from 'firebase/storage';
import { firebaseFunctions, firestore } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';
import { AuthService } from '../../core/services/auth.service';
import {
  APPLICATION_FILE_TYPES,
  JobApplication,
  JobApplicationStatus,
  JobInterview,
  MAX_APPLICATION_FILE_BYTES,
  ReviewedApplication,
} from '../../core/models/job.model';
import { safeFileName } from '../documents/document-formats';

export interface UploadedApplicationFile {
  path: string;
  name: string;
}

export interface JobApplicationInput {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  coverLetter: string;
  cv: UploadedApplicationFile;
  coverLetterFile: UploadedApplicationFile | null;
}

/** The content type for an allowed CV or cover letter file, or null. */
export function applicationFileType(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return APPLICATION_FILE_TYPES[extension] ?? null;
}

/** Why a file can't be sent, or null when it's fine. */
export function applicationFileProblem(file: File): string | null {
  if (!applicationFileType(file)) return 'Choose a PDF or Word file (.pdf, .docx or .doc).';
  if (file.size <= 0) return 'This file is empty.';
  if (file.size > MAX_APPLICATION_FILE_BYTES) return 'This file is larger than 5 MB.';
  return null;
}

/**
 * Apply on Zebron: files go to Storage jobApplications/{uid}/{jobId}/, then
 * submitJobApplication saves jobApplications/{jobId}_{uid} and sends the
 * candidate's confirmation email. Reviewers list and update applications
 * through jobApplicationAction.
 */
@Injectable({ providedIn: 'root' })
export class JobApplicationService {
  private readonly auth = inject(AuthService);

  private uid(): string {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) throw new Error('Sign in to apply.');
    return uid;
  }

  /** The signed-in person's application for this job, or null. */
  async mine(jobId: string): Promise<JobApplication | null> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) return null;
    const snap = await getDoc(doc(firestore, 'jobApplications', `${jobId}_${uid}`));
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as JobApplication) : null;
  }

  /** Uploads a CV or cover letter; reports progress from 0 to 100. */
  upload(jobId: string, file: File, onProgress: (percent: number) => void): Promise<UploadedApplicationFile> {
    const contentType = applicationFileType(file);
    if (!contentType) return Promise.reject(new Error('Choose a PDF or Word file.'));
    const name = safeFileName(file.name) || 'document';
    const path = `jobApplications/${this.uid()}/${jobId}/${Date.now()}-${name}`;
    const task = uploadBytesResumable(ref(firebaseStorage, path), file, { contentType });
    return new Promise((resolve, reject) => {
      task.on(
        'state_changed',
        (snapshot) => onProgress(snapshot.totalBytes ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100) : 0),
        reject,
        () => resolve({ path, name: file.name.slice(0, 200) }),
      );
    });
  }

  async submit(input: JobApplicationInput): Promise<string> {
    const callable = httpsCallable<JobApplicationInput, { id: string }>(firebaseFunctions, 'submitJobApplication');
    const result = await callable(input);
    return result.data.id;
  }

  /** Every application the signed-in person has sent, newest first (My applications). */
  async allMine(): Promise<JobApplication[]> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) return [];
    const snap = await getDocs(query(collection(firestore, 'jobApplications'), where('userId', '==', uid), limit(200)));
    return snap.docs
      .map((item) => ({ id: item.id, ...item.data() }) as JobApplication)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  }

  // ---------------------------------------------------------------------
  // Reviewers: Zebron administrators (organizationId null) and the posting
  // organization's owners, administrators and managers (jobApplicationAction)
  // ---------------------------------------------------------------------

  private action<T>(data: Record<string, unknown>): Promise<T> {
    return httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'jobApplicationAction')(data).then((result) => result.data);
  }

  /** Newest first. With an organization: its applications; without: all (platform administrators). */
  async review(organizationId: string | null, jobId?: string): Promise<ReviewedApplication[]> {
    const result = await this.action<{ applications: ReviewedApplication[] }>({ action: 'list', organizationId, jobId: jobId || null });
    return result.applications;
  }

  async update(id: string, status: JobApplicationStatus, notes: string): Promise<void> {
    await this.action({ action: 'update', applicationId: id, status, notes: notes.slice(0, 4000) });
  }

  async fileUrl(id: string, which: 'cv' | 'coverLetterFile'): Promise<string> {
    return (await this.action<{ url: string }>({ action: 'file', applicationId: id, which })).url;
  }

  /** Schedules or changes the interview; the candidate gets one email and a notification. */
  async scheduleInterview(id: string, interview: JobInterview): Promise<void> {
    await this.action({ action: 'interview', applicationId: id, interview });
  }

  // Offer letters (ZEB-PLT-ARC-004 phase 3). Zebron sends nothing to the candidate.

  /** The letter (or, for owners and administrators, a prefilled draft); managers get null until it exists. */
  offerLetter(id: string): Promise<{ letter: OfferLetter | null; isDraft: boolean; canEdit: boolean }> {
    return this.action({ action: 'offerLetter', applicationId: id });
  }

  /** Owners and administrators: saves the next revision. */
  saveOfferLetter(id: string, letter: Omit<OfferLetter, 'revision' | 'updatedAt' | 'updatedByName' | 'sent' | 'emails'>): Promise<{ letter: OfferLetter }> {
    return this.action({ action: 'saveOfferLetter', applicationId: id, letter });
  }

  /** Owners, administrators and managers: records that someone sent it (or undoes that). */
  markOfferSent(id: string, sentAt: number, note: string, undo = false): Promise<{ letter: OfferLetter }> {
    return this.action({ action: undo ? 'clearOfferSent' : 'markOfferSent', applicationId: id, sentAt, note });
  }

  /** Send by email: who it can come from, who it goes to, what is left today. Sends nothing. */
  offerEmailOptions(id: string): Promise<OfferEmailOptions> {
    return this.offerEmail({ action: 'options', applicationId: id });
  }

  /** The PDF of the saved letter, or the exact copy of an email already sent. */
  offerLetterPdf(id: string, emailId = ''): Promise<{ pdf: string; name: string }> {
    return this.offerEmail({ action: 'pdf', applicationId: id, emailId });
  }

  /** Emails the saved revision to the candidate. The same requestId never sends twice. */
  sendOfferLetter(id: string, input: { requestId: string; senderId: string; revision: number; to: string }): Promise<{ letter: OfferLetter }> {
    return this.offerEmail({ action: 'send', applicationId: id, ...input });
  }

  private async offerEmail<T>(data: Record<string, unknown>): Promise<T> {
    return (await httpsCallable<unknown, T>(firebaseFunctions, 'offerLetterEmail')(data)).data;
  }

  /** Cancels the interview (no email). */
  async cancelInterview(id: string): Promise<void> {
    await this.action({ action: 'cancelInterview', applicationId: id });
  }
}
