import { Injectable, PLATFORM_ID, REQUEST_CONTEXT, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { ZebronRequestContext } from '../../core/country/country';
import { Category } from '../../core/models/category.model';
import { Location } from '../../core/models/location.model';
import { Resource } from '../../core/models/resource.model';
import { ResourceType } from '../../core/models/resource-type.model';
import { CategoryService } from '../../core/services/category.service';
import { LocationService } from '../../core/services/location.service';
import { ResourceService } from '../../core/services/resource.service';
import { ResourceTypeService } from '../../core/services/resource-type.service';
import { BootcampDetails } from '../bootcamps/bootcamp.model';
import { BootcampService } from '../bootcamps/bootcamp.service';
import { reviveDirectoryValue } from './directory-json';

/** Compact public directory, built by server.ts (cached 5 minutes there). */
export const DIRECTORY_URL = '/api/directory';

/** How long a visit keeps the directory before asking again. */
const VISIT_CACHE_MS = 5 * 60 * 1000;

/** Everything /resources and /bootcamps list. */
export interface PublicDirectory {
  /** Published resources, newest first. */
  resources: Resource[];
  /** Active categories by sortOrder. */
  categories: Category[];
  /** Every place, by city. */
  locations: Location[];
  /** Every resource type by sortOrder (filter on `active`). */
  resourceTypes: ResourceType[];
  bootcamps: BootcampDetails[];
}

/**
 * The public resources directory for /resources and /bootcamps, loaded once
 * per visit (5 minutes) from /api/directory: one small download instead of
 * about 250 Firestore reads per visitor. On the server it uses server.ts's
 * copy (request context); when neither is available (offline, ng serve
 * without credentials) it reads Firestore as before. What it loads is
 * handed to the resource page, so a resource opened from a list needs no
 * reads of its own.
 */
@Injectable({ providedIn: 'root' })
export class DirectoryService {
  private readonly context = inject(REQUEST_CONTEXT, { optional: true }) as ZebronRequestContext | null;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly resourceService = inject(ResourceService);
  private readonly categoryService = inject(CategoryService);
  private readonly locationService = inject(LocationService);
  private readonly resourceTypeService = inject(ResourceTypeService);
  private readonly bootcampService = inject(BootcampService);

  private current: { at: number; load: Promise<PublicDirectory>; loaded?: PublicDirectory } | null = null;

  /** What load() already has, without waiting (null: load() first). */
  ready(): PublicDirectory | null {
    return this.current && Date.now() - this.current.at <= VISIT_CACHE_MS ? (this.current.loaded ?? null) : null;
  }

  load(): Promise<PublicDirectory> {
    if (!this.current || Date.now() - this.current.at > VISIT_CACHE_MS) {
      const load = this.fetchDirectory().then((directory) => {
        this.share(directory);
        if (this.current?.load === load) this.current.loaded = directory;
        return directory;
      });
      this.current = { at: Date.now(), load };
      load.catch(() => (this.current = null));
    }
    return this.current.load;
  }

  private async fetchDirectory(): Promise<PublicDirectory> {
    try {
      const json = await this.json();
      if (json) {
        const raw = JSON.parse(json, reviveDirectoryValue) as Omit<PublicDirectory, 'bootcamps'> & {
          bootcamps: ({ id: string } & Record<string, unknown>)[];
        };
        if (Array.isArray(raw.resources) && Array.isArray(raw.categories)) {
          return {
            resources: raw.resources,
            categories: raw.categories,
            locations: raw.locations ?? [],
            resourceTypes: raw.resourceTypes ?? [],
            bootcamps: this.bootcampService.adoptAll(raw.bootcamps ?? []),
          };
        }
      }
    } catch {
      // Offline with nothing saved, or the endpoint is missing: Firestore below.
    }

    const [resources, categories, locations, resourceTypes, bootcamps] = await Promise.all([
      this.resourceService.getPublishedResources(),
      this.categoryService.getActiveCategories(),
      this.locationService.getAllLocations().catch(() => [] as Location[]),
      this.resourceTypeService.getAllResourceTypes().catch(() => [] as ResourceType[]),
      this.bootcampService.listAllCached().catch(() => [] as BootcampDetails[]),
    ]);
    return { resources, categories, locations, resourceTypes, bootcamps };
  }

  private async json(): Promise<string | null> {
    if (!this.isBrowser) {
      return this.context?.directoryJson ? this.context.directoryJson() : null;
    }
    const response = await fetch(DIRECTORY_URL, { headers: { accept: 'application/json' } });
    return response.ok ? response.text() : null;
  }

  /** Lets the resource page show any of these at once, with no reads. */
  private share(directory: PublicDirectory): PublicDirectory {
    this.resourceService.remember(directory.resources);
    directory.categories.forEach((category) => this.categoryService.rememberCategory(category.id, category));
    this.locationService.remember(directory.locations);
    return directory;
  }
}
