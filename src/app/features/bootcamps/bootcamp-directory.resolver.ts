import { Injectable, inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Location } from '../../core/models/location.model';
import { Resource } from '../../core/models/resource.model';
import { CategoryService } from '../../core/services/category.service';
import { LocationService } from '../../core/services/location.service';
import { ResourceService } from '../../core/services/resource.service';
import { resourceKind } from '../resources/resource-kinds';
import { BootcampProgram } from './bootcamp.model';
import { BootcampService } from './bootcamp.service';

/** A bootcamp on /bootcamps: its resource, programs and place. */
export interface BootcampEntry {
  resource: Resource;
  programs: BootcampProgram[];
  /** "City, ST", or '' when it has no location. */
  place: string;
}

/**
 * Loads every published bootcamp (resources in a Bootcamps category) with
 * its programs before /bootcamps renders, so the server-rendered page lists
 * them for Google. Never fails: an empty list shows instead.
 */
export const bootcampDirectoryResolver: ResolveFn<BootcampEntry[]> = async () => {
  const cache = inject(BootcampDirectoryCache);
  if (cache.entries && Date.now() - cache.at < DIRECTORY_CACHE_MS) {
    return cache.entries;
  }

  const categoryService = inject(CategoryService);
  const resourceService = inject(ResourceService);
  const locationService = inject(LocationService);
  const bootcampService = inject(BootcampService);

  try {
    const [categories, resources, details, locations] = await Promise.all([
      categoryService.getActiveCategories(),
      resourceService.getPublishedResources(),
      bootcampService.listAllCached().catch(() => []),
      locationService.getAllLocations().catch(() => [] as Location[]),
    ]);

    const bootcampCategories = categories.filter((category) => resourceKind(category).kind === 'bootcamp');
    const bootcampCategoryIds = new Set(bootcampCategories.map((category) => category.id));
    const programsById = new Map(details.map((item) => [item.resourceId, item.programs]));
    const placesById = new Map(locations.map((place) => [place.id ?? '', [place.city, place.state].filter(Boolean).join(', ')]));

    const entries = resources
      .filter((resource) => bootcampCategoryIds.has(resource.categoryId))
      .map((resource) => ({
        resource,
        programs: programsById.get(resource.id) ?? [],
        place: (resource.locationId && placesById.get(resource.locationId)) || '',
      }));

    // A bootcamp opened from here renders at once, with no reads of its own
    // for the resource, category, location or programs.
    resourceService.remember(entries.map((entry) => entry.resource));
    bootcampCategories.forEach((category) => categoryService.rememberCategory(category.id, category));
    locationService.remember(locations);

    cache.entries = entries;
    cache.at = Date.now();
    return entries;
  } catch (error) {
    console.error('Failed to load bootcamps:', error);
    return [];
  }
};

/** How long a visit reuses the /bootcamps list (Back, or a second visit). */
const DIRECTORY_CACHE_MS = 5 * 60 * 1000;

/** The /bootcamps list for this visit (one per request on the server). */
@Injectable({ providedIn: 'root' })
export class BootcampDirectoryCache {
  entries: BootcampEntry[] | null = null;
  at = 0;
}
