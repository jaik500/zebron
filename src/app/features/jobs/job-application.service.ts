import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { firebaseFunctions, firebaseStorage, firestore } from '../../core/services/firebase-config';
import { AuthService } from '../../core/services/auth.service';
import {
  APPLICATION_FILE_TYPES,
  JobApplication,
  JobApplicationStatus,
  MAX_APPLICATION_FILE_BYTES,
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
 * emails. Platform administrators list and update applications here too.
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

  // ---------------------------------------------------------------------
  // Platform administrators (Admin → Jobs → Applications)
  // ---------------------------------------------------------------------

  /** Newest first: one job's applications, or the latest 500. */
  async list(jobId?: string): Promise<JobApplication[]> {
    const applications = collection(firestore, 'jobApplications');
    const snap = await getDocs(
      jobId ? query(applications, where('jobId', '==', jobId)) : query(applications, orderBy('createdAt', 'desc'), limit(500)),
    );
    return snap.docs
      .map((item) => ({ id: item.id, ...item.data() }) as JobApplication)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  }

  async update(id: string, status: JobApplicationStatus, notes: string): Promise<void> {
    await updateDoc(doc(firestore, 'jobApplications', id), { status, notes: notes.slice(0, 4000), updatedAt: serverTimestamp() });
  }

  fileUrl(path: string): Promise<string> {
    return getDownloadURL(ref(firebaseStorage, path));
  }
}
