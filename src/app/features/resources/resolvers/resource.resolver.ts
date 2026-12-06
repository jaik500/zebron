import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Resource } from '../../../core/models/resource.model';
import { CategoryService } from '../../../core/services/category.service';
import { ResourceStore } from '../stores/resource.store';

export const resourceResolver: ResolveFn<Resource | null> = async (route) => {
  const resourceStore = inject(ResourceStore);
  const categories = inject(CategoryService);

  const slug = route.paramMap.get('slug');


  if (!slug) {
    return null;
  }

  const resource = await resourceStore.loadResourceBySlug(slug);

  // The page needs the category before the server sends the HTML: a bootcamp
  // says so in its title and search snippet.
  if (resource?.categoryId) {
    try {
      categories.rememberCategory(resource.categoryId, await categories.getCategoryById(resource.categoryId));
    } catch {
      // The page loads it again.
    }
  }

  return resource;
};