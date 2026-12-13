import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { isJobOpen, Job } from '../../../core/models/job.model';
import { JobStore } from '../stores/job.store';

/**
 * Loads the job before /jobs/:id renders, so the server-rendered page
 * (app.routes.server.ts) already holds the job and its Google job data.
 * An unavailable job resolves to null; the page shows its own message.
 *
 * Opened from the job board, the board's copy of the job is shown at once
 * and the full job (description) is read behind it, so the click never
 * waits for Firestore.
 */
export const jobResolver: ResolveFn<Job | null> = async (route) => {
  const store = inject(JobStore);
  const id = route.paramMap.get('id');

  if (!id) {
    return null;
  }

  // Already loaded (for example during hydration after server rendering).
  const current = store.selectedJob();
  if (current?.id === id && !store.selectedJobPreview()) {
    return current;
  }

  // On the job board's list (browser only: the server's list is empty).
  const listed = store.jobs().find((job) => job.id === id);
  if (listed && isJobOpen(listed)) {
    void store.loadPublicJob(id, listed);
    return listed;
  }

  await store.loadPublicJob(id);
  return store.selectedJob();
};
