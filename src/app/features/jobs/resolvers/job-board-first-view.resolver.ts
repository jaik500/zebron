import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { forServerPage } from '../../../core/performance/drawn-by-server';
import { JobStore } from '../stores/job.store';

/** /jobs drawn by the server with the first jobs of the visitor's country. */
export const jobBoardFirstViewResolver: ResolveFn<true> = () => {
  const store = inject(JobStore);
  return forServerPage(() => store.loadActiveJobs());
};
