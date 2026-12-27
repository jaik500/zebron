import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { shelfPath, storyBySlug } from './stories';

/** An address that is no story goes back to the shelf. */
export const storyExists: CanActivateFn = (route) =>
  !!storyBySlug(route.paramMap.get('slug')) ||
  inject(Router).parseUrl(shelfPath(route.data['storiesArea'] === 'cm' ? 'cm' : 'stories'));
