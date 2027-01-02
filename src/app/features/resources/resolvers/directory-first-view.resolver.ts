import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { forServerPage } from '../../../core/performance/drawn-by-server';
import { DirectoryService } from '../directory.service';
import { ResourceTopicService } from '../resource-topic.service';

/** /resources drawn by the server with its topics and resources (ResourceListComponent uses DirectoryService.ready()). */
export const directoryFirstViewResolver: ResolveFn<true> = () => {
  const directory = inject(DirectoryService);
  const topics = inject(ResourceTopicService);
  return forServerPage(() => Promise.all([directory.load(), topics.load()]));
};
