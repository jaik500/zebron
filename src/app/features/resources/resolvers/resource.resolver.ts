import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Resource } from '../../../core/models/resource.model';
import { CategoryService } from '../../../core/services/category.service';
import { ResourceService } from '../../../core/services/resource.service';
import { ResourceStore } from '../stores/resource.store';

/**
 * Loads the resource (and its category) before /resources/:slug renders,
 * so the server-rendered page is complete. Opened from /resources or
 * /bootcamps, the list's copy is used: the page shows at once, no reads.
 */
export const resourceResolver: ResolveFn<Resource | null> = async (route) => {
  const resourceStore = inject(ResourceStore);
  const categories = inject(CategoryService);

  const slug = route.paramMap.get('slug');

  if (!slug) {
    return null;
  }

  const listed = inject(ResourceService).remembered(slug);
  const resource = listed ?? (await resourceStore.loadResourceBySlug(slug));
  if (listed) {
    resourceStore.showResource(listed);
  }

  // The page needs the category before the server sends the HTML: a bootcamp
  // says so in its title and search snippet.
  if (resource?.categoryId && categories.resolvedCategory(resource.categoryId) === undefined) {
    try {
      categories.rememberCategory(resource.categoryId, await categories.getCategoryById(resource.categoryId));
    } catch {
      // The page loads it again.
    }
  }

  return resource;
};
