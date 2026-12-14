import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Resource } from '../../core/models/resource.model';
import { DirectoryService } from '../resources/directory.service';
import { resourceKind } from '../resources/resource-kinds';
import { BootcampProgram } from './bootcamp.model';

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
 * them for Google. The data comes from DirectoryService (/api/directory,
 * kept 5 minutes on the server and for the visit), which also hands it to
 * the resource page: a bootcamp opened from here needs no reads. Never
 * fails: an empty list shows instead.
 */
export const bootcampDirectoryResolver: ResolveFn<BootcampEntry[]> = async () => {
  try {
    const { categories, resources, bootcamps, locations } = await inject(DirectoryService).load();

    const bootcampCategoryIds = new Set(
      categories.filter((category) => resourceKind(category).kind === 'bootcamp').map((category) => category.id),
    );
    const programsById = new Map(bootcamps.map((item) => [item.resourceId, item.programs]));
    const placesById = new Map(locations.map((place) => [place.id ?? '', [place.city, place.state].filter(Boolean).join(', ')]));

    return resources
      .filter((resource) => bootcampCategoryIds.has(resource.categoryId))
      .map((resource) => ({
        resource,
        programs: programsById.get(resource.id) ?? [],
        place: (resource.locationId && placesById.get(resource.locationId)) || '',
      }));
  } catch (error) {
    console.error('Failed to load bootcamps:', error);
    return [];
  }
};
