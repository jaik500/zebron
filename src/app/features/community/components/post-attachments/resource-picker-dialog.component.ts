import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { ResourceService } from '../../../../core/services/resource.service';
import { CourseService } from '../../../courses/course.service';
import { CommunityPostResource } from '../../models/community-post.model';
import { RESOURCE_DESCRIPTION_MAX, RESOURCE_TITLE_MAX, cleanResource, linkHost, normalizeLink } from './post-attachments';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CountryService } from '../../../../core/country/country.service';
import { isCountryCode, resourceCountry } from '../../../../core/country/country';
import { LocationService } from '../../../../core/services/location.service';

type PickerTab = 'resource' | 'course' | 'link';

interface PickerItem {
  key: string;
  title: string;
  subtitle: string;
  resource: CommunityPostResource;
}

/** The community the post is for: null for the public Zebron Community. */
export interface ResourcePickerData {
  organizationId: string | null;
}

/**
 * Pick what to share in a Community post: a resource from Zebron's
 * Resource directory, a Zebron course (and, in an organization's community,
 * that organization's courses), or any https web page.
 * Closes with a CommunityPostResource, or nothing when cancelled.
 */
@Component({
  selector: 'app-resource-picker-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-brand" aria-hidden="true">link</mat-icon>
      {{ 'Share a resource' | t }}
    </h2>

    <mat-dialog-content class="!pt-1">
      <div class="mb-3 flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-1" role="tablist" [attr.aria-label]="'What to share' | t">
        @for (item of tabs; track item.key) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="tab() === item.key"
            (click)="tab.set(item.key)"
            [class]="tab() === item.key
              ? 'inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow-sm'
              : 'inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900'"
          >
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ item.icon }}</mat-icon>
            {{ item.label | t }}
          </button>
        }
      </div>

      @if (tab() === 'link') {
        <div class="flex flex-col gap-3">
          <label class="block text-sm">
            <span class="font-medium text-slate-700">{{ 'Web address' | t }}</span>
            <input
              type="url"
              inputmode="url"
              [(ngModel)]="linkUrl"
              (blur)="suggestTitle()"
              placeholder="https://example.com/article"
              class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            @if (linkUrl().trim() && !normalizedLink()) {
              <span class="mt-1 block text-xs text-rose-700">{{ 'Enter a full https web address.' | t }}</span>
            }
          </label>
          <label class="block text-sm">
            <span class="font-medium text-slate-700">{{ 'Title' | t }}</span>
            <input
              [(ngModel)]="linkTitle"
              [maxlength]="titleMax"
              [placeholder]="'What is it?' | t"
              class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </label>
          <label class="block text-sm">
            <span class="font-medium text-slate-700">{{ 'Why it\\'s useful' | t }} <span class="font-normal text-slate-500">{{ '(optional)' | t }}</span></span>
            <textarea
              [(ngModel)]="linkDescription"
              [maxlength]="descriptionMax"
              rows="3"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            ></textarea>
          </label>
        </div>
      } @else {
        <label class="relative mb-2 block">
          <span class="sr-only">{{ 'Search' | t }}</span>
          <mat-icon class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
          <input
            type="search"
            [(ngModel)]="search"
            [placeholder]="(tab() === 'resource' ? 'Search resources' : 'Search courses') | t"
            class="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>

        @if (loading()) {
          <p class="py-6 text-center text-sm text-slate-500">{{ 'Loading…' | t }}</p>
        } @else if (error()) {
          <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
        } @else if (!shown().length) {
          <p class="py-6 text-center text-sm text-slate-500">{{ 'Nothing matches.' | t }}</p>
        } @else {
          <ul class="max-h-[46vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200" role="listbox" [attr.aria-label]="(tab() === 'resource' ? 'Resources' : 'Courses') | t">
            @for (item of shown(); track item.key) {
              <li role="option" [attr.aria-selected]="selectedKey() === item.key">
                <button
                  type="button"
                  (click)="selectedKey.set(item.key)"
                  (dblclick)="selectedKey.set(item.key); confirm()"
                  [class]="selectedKey() === item.key
                    ? 'flex w-full items-start gap-2 bg-brand-soft px-3 py-2 text-left'
                    : 'flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-slate-50'"
                >
                  <mat-icon class="mt-0.5 !h-5 !w-5 shrink-0 !text-[20px]" [class.text-brand]="selectedKey() === item.key" [class.text-slate-300]="selectedKey() !== item.key" aria-hidden="true">
                    {{ selectedKey() === item.key ? 'radio_button_checked' : 'radio_button_unchecked' }}
                  </mat-icon>
                  <span class="min-w-0">
                    <span class="block truncate text-sm font-semibold text-slate-900">{{ item.title }}</span>
                    @if (item.subtitle) {
                      <span class="line-clamp-2 block text-xs text-slate-500">{{ item.subtitle }}</span>
                    }
                  </span>
                </button>
              </li>
            }
          </ul>
          @if (matching().length > shown().length) {
            <p class="mt-2 text-xs text-slate-500">{{ 'Showing {0} of {1}. Search to narrow it down.' | t: [shown().length, matching().length] }}</p>
          }
        }
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'Cancel' | t }}</button>
      <button mat-flat-button type="button" [disabled]="!choice()" (click)="confirm()">{{ 'Add to post' | t }}</button>
    </mat-dialog-actions>
  `,
})
export class ResourcePickerDialogComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<ResourcePickerDialogComponent, CommunityPostResource>);
  private readonly data = inject<ResourcePickerData | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly resourceService = inject(ResourceService);
  private readonly courseService = inject(CourseService);
  private readonly locationService = inject(LocationService);
  private readonly country = inject(CountryService).country;

  protected readonly titleMax = RESOURCE_TITLE_MAX;
  protected readonly descriptionMax = RESOURCE_DESCRIPTION_MAX;
  protected readonly tabs: { key: PickerTab; label: string; icon: string }[] = [
    { key: 'resource', label: 'Zebron resources', icon: 'travel_explore' },
    { key: 'course', label: 'Courses', icon: 'school' },
    { key: 'link', label: 'Web link', icon: 'link' },
  ];

  protected readonly tab = signal<PickerTab>('resource');
  protected readonly search = signal('');
  protected readonly selectedKey = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly resources = signal<PickerItem[]>([]);
  private readonly courses = signal<PickerItem[]>([]);

  protected readonly linkUrl = signal('');
  protected readonly linkTitle = signal('');
  protected readonly linkDescription = signal('');
  protected readonly normalizedLink = computed(() => normalizeLink(this.linkUrl()));

  async ngOnInit(): Promise<void> {
    const organizationId = this.data?.organizationId ?? null;
    try {
      const [resources, zebronCourses, organizationCourses] = await Promise.all([
        this.resourceService.getPublishedResources(),
        this.courseService.listPublished(null),
        organizationId ? this.courseService.listPublished(organizationId).catch(() => []) : Promise.resolve([]),
      ]);
      // The person's country first, then resources for anyone (WORLD), then other
      // countries; same rule as /resources (resourceCountry). Places are read only
      // when some resource has no saved country.
      const needPlaces = resources.some((item) => item.country !== 'WORLD' && !isCountryCode(item.country) && item.locationId);
      const places = needPlaces ? await this.locationService.getAllLocations().catch(() => []) : [];
      const placeById = new Map(places.map((place) => [place.id ?? '', place]));
      const here = this.country();
      const rank = (item: (typeof resources)[number]) => {
        const where = resourceCountry(item, item.locationId ? placeById.get(item.locationId) : null);
        return where === here ? 0 : where === 'WORLD' ? 1 : 2;
      };
      this.resources.set(
        resources
          .filter((item) => item.slug && item.name)
          .map((item) => ({ item, rank: rank(item) }))
          .sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name))
          .map(({ item }) => item)
          .map((item) => ({
            key: `resource:${item.id ?? item.slug}`,
            title: item.name,
            subtitle: item.description ?? '',
            resource: {
              kind: 'resource' as const,
              title: item.name,
              url: `/resources/${item.slug}`,
              description: (item.description ?? '').slice(0, RESOURCE_DESCRIPTION_MAX),
              ...(item.id ? { refId: item.id } : {}),
            },
          })),
      );
      const courseItem = (course: { id: string; title: string; summary?: string }, org: string | null): PickerItem => ({
        key: `course:${org ?? 'zebron'}:${course.id}`,
        title: course.title,
        subtitle: [org ? 'Your organization' : 'Zebron', course.summary].filter(Boolean).join(' · '),
        resource: {
          kind: 'course',
          title: course.title,
          url: org ? `/partner/org/${org}/courses/${course.id}` : `/courses/${course.id}`,
          description: (course.summary ?? '').slice(0, RESOURCE_DESCRIPTION_MAX),
          refId: course.id,
        },
      });
      this.courses.set([
        ...organizationCourses.map((course) => courseItem(course, organizationId)),
        ...zebronCourses.map((course) => courseItem(course, null)),
      ]);
    } catch (error) {
      console.error('[Resource picker]', error);
      this.error.set('Resources and courses could not be loaded. You can still share a web link.');
    } finally {
      this.loading.set(false);
    }
  }

  protected readonly matching = computed(() => {
    const items = this.tab() === 'resource' ? this.resources() : this.courses();
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return items;
    return items.filter((item) => {
      const text = `${item.title} ${item.subtitle}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  });

  protected readonly shown = computed(() => this.matching().slice(0, 60));

  protected readonly choice = computed<CommunityPostResource | null>(() => {
    if (this.tab() === 'link') {
      const url = this.normalizedLink();
      if (!url) return null;
      return cleanResource({
        kind: 'link',
        url,
        title: this.linkTitle().trim() || linkHost(url),
        description: this.linkDescription(),
      });
    }
    const items = this.tab() === 'resource' ? this.resources() : this.courses();
    const item = items.find((candidate) => candidate.key === this.selectedKey());
    return item ? cleanResource(item.resource) : null;
  });

  /** Fills in the title with the site's name when it is still empty. */
  protected suggestTitle(): void {
    const url = this.normalizedLink();
    if (url && !this.linkTitle().trim()) {
      this.linkTitle.set(linkHost(url));
    }
  }

  protected confirm(): void {
    const resource = this.choice();
    if (resource) {
      this.dialogRef.close(resource);
    }
  }
}
