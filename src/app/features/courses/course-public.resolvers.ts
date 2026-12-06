import { inject } from '@angular/core';
import { ActivatedRoute, ResolveFn } from '@angular/router';

import { courseContextFromRoute } from './course.model';
import { CourseStore } from './course.store';

/**
 * Zebron course pages load before they render, so the page the server sends
 * (and Google reads) already holds the course or the catalog. The pages see
 * `data.coursePreloaded` and do not load the same thing again.
 */
export const publicCourseCatalogResolver: ResolveFn<boolean> = async (route) => {
  const store = inject(CourseStore);
  store.setContext(courseContextFromRoute({ snapshot: route } as ActivatedRoute));
  await store.loadCatalog();
  return true;
};

export const publicCourseResolver: ResolveFn<boolean> = async (route) => {
  const store = inject(CourseStore);
  store.setContext(courseContextFromRoute({ snapshot: route } as ActivatedRoute));
  await store.openCourse(route.paramMap.get('courseId') ?? '');
  return true;
};
