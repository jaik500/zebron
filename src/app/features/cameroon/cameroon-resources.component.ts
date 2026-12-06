import { Component, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { ResourceCardComponent } from '../resources/components/resource-card/resource-card.component';

import { LocalizationService } from '../../core/services/localization.service';
import { CountryService } from '../../core/country/country.service';
import { SeoService } from '../../core/services/seo.service';
import { ResourceService } from '../../core/services/resource.service';
import { LocationService } from '../../core/services/location.service';
import { CategoryService } from '../../core/services/category.service';
import { ResourceTypeService } from '../../core/services/resource-type.service';
import { resourceCountry } from '../../core/country/country';
import { Resource } from '../../core/models/resource.model';
import { Category } from '../../core/models/category.model';
import { ResourceType } from '../../core/models/resource-type.model';
import { Location } from '../../core/models/location.model';
import {
  CATEGORY_NAMES,
  TYPE_ICONS,
  TYPE_NAMES,
  cameroonResourcesText,
  isEnglish,
} from './cameroon-resources.i18n';
import { groupByType, plain } from './cameroon-resources';

/**
 * Resources in Cameroon (/cm/ressources): the resource types first, each with
 * how many Cameroonian resources it has, then the resources grouped by type.
 * A type or an area (category) narrows the list; the search box matches the
 * name, description, tags, city and area.
 *
 * Cameroonian resources are those whose resourceCountry() is CM. French
 * first; English when the person chose it. Like /cm, the visit uses Cameroon
 * and French unless the person chose otherwise.
 */
@Component({
  selector: 'app-cameroon-resources',
  standalone: true,
  imports: [RouterLink, MatIconModule, ResourceCardComponent],
  template: `
    <!-- mt-16: room for the fixed site header, as on other pages -->
    <div class="mt-16 min-h-screen overflow-x-clip bg-slate-50">
      <!-- ======================= HEADER ======================= -->
      <section class="relative overflow-hidden bg-[#032D42] text-white">
        <div aria-hidden="true" class="flex h-1.5">
          <span class="flex-1 bg-[#007A5E]"></span>
          <span class="flex-1 bg-[#CE1126]"></span>
          <span class="flex-1 bg-[#FCD116]"></span>
        </div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-0">
          <div class="absolute -right-24 -top-16 h-72 w-72 rounded-full border-[40px] border-[#007979]/20"></div>
        </div>
        <div class="relative mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-12 lg:px-8">
          <nav [attr.aria-label]="t().breadcrumbHere" class="flex items-center gap-1.5 text-xs font-semibold text-white/70">
            <a routerLink="/cm" class="rounded hover:text-white hover:underline">{{ t().breadcrumbHome }}</a>
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">chevron_right</mat-icon>
            <span aria-current="page" class="text-[#12BFC3]">{{ t().breadcrumbHere }}</span>
          </nav>
          <h1 class="mt-4 text-3xl font-black leading-tight sm:text-4xl">{{ t().title }}</h1>
          <p class="mt-3 max-w-3xl text-base leading-relaxed text-white/80">{{ t().intro }}</p>

          <label for="cmResourceSearch" class="sr-only">{{ t().searchLabel }}</label>
          <div class="mt-6 flex max-w-xl items-center gap-2 rounded-xl bg-white px-3 py-2 text-gray-900 shadow-lg">
            <mat-icon aria-hidden="true" class="text-gray-400">search</mat-icon>
            <input
              id="cmResourceSearch"
              type="search"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              [placeholder]="t().searchPlaceholder"
              class="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
      </section>

      <div class="mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:px-8">
        <!-- ======================= TYPES ======================= -->
        <section aria-labelledby="cmTypesTitle">
          <h2 id="cmTypesTitle" class="text-xl font-black text-[#032D42]">{{ t().typesTitle }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ t().typesText }}</p>

          @if (loading()) {
            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-hidden="true">
              @for (i of [1, 2, 3, 4, 5]; track i) {
                <div class="h-28 animate-pulse rounded-2xl bg-white"></div>
              }
            </div>
          } @else {
            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" role="group" [attr.aria-label]="t().typesTitle">
              <button
                type="button"
                (click)="selectType(null)"
                [attr.aria-pressed]="selectedType() === null"
                [class]="typeCard(selectedType() === null, true)"
              >
                <mat-icon aria-hidden="true" class="text-[#007979]">apps</mat-icon>
                <span class="mt-2 block font-bold text-[#032D42]">{{ t().allTypes }}</span>
                <span class="mt-0.5 block text-xs text-gray-600">{{ count(cameroonResources().length) }}</span>
              </button>
              @for (group of groups(); track group.id) {
                <button
                  type="button"
                  (click)="selectType(group.id)"
                  [attr.aria-pressed]="selectedType() === group.id"
                  [disabled]="!group.resources.length"
                  [class]="typeCard(selectedType() === group.id, group.resources.length > 0)"
                >
                  <mat-icon aria-hidden="true" [class]="group.resources.length ? 'text-[#007979]' : 'text-gray-400'">{{ group.icon }}</mat-icon>
                  <span class="mt-2 block font-bold text-[#032D42]">{{ group.name }}</span>
                  @if (group.resources.length) {
                    <span class="mt-0.5 block text-xs text-gray-600">{{ count(group.resources.length) }}</span>
                  } @else {
                    <span class="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{{ t().soon }}</span>
                  }
                  <span class="mt-1 block text-xs leading-snug text-gray-500">{{ group.description }}</span>
                </button>
              }
            </div>
          }
        </section>

        <!-- ======================= RESOURCES ======================= -->
        <section aria-labelledby="cmResourcesTitle" class="mt-10">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <h2 id="cmResourcesTitle" class="text-xl font-black text-[#032D42]">{{ t().resourcesTitle }}</h2>
            @if (areas().length > 1) {
              <div class="flex flex-wrap items-center gap-1.5" role="group" [attr.aria-label]="t().areasLabel">
                <span class="mr-1 text-xs font-bold uppercase tracking-wider text-gray-500">{{ t().areasLabel }}</span>
                <button type="button" (click)="selectedArea.set(null)" [attr.aria-pressed]="selectedArea() === null" [class]="chip(selectedArea() === null)">
                  {{ t().allAreas }}
                </button>
                @for (area of areas(); track area.id) {
                  <button type="button" (click)="toggleArea(area.id)" [attr.aria-pressed]="selectedArea() === area.id" [class]="chip(selectedArea() === area.id)">
                    {{ area.name }}
                  </button>
                }
              </div>
            }
          </div>

          @if (loading()) {
            <p class="mt-6 text-sm text-gray-600" role="status">{{ t().loading }}</p>
          } @else if (failed()) {
            <div class="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
              {{ t().loadError }}
              <button type="button" (click)="load()" class="ml-2 font-bold underline">{{ t().retry }}</button>
            </div>
          } @else if (!cameroonResources().length) {
            <p class="mt-6 rounded-2xl bg-white p-6 text-sm text-gray-700 shadow-sm">{{ t().noneYet }}</p>
          } @else if (!shownGroups().length) {
            <div class="mt-6 rounded-2xl bg-white p-6 text-sm text-gray-700 shadow-sm" role="status">
              {{ t().empty }}
              <button type="button" (click)="clearFilters()" class="ml-2 font-bold text-[#007979] underline">{{ t().clear }}</button>
            </div>
          } @else {
            @for (group of shownGroups(); track group.id) {
              <div class="mt-6">
                <h3 class="flex items-center gap-2 text-base font-black text-[#032D42]">
                  <mat-icon aria-hidden="true" class="text-[#007979]">{{ group.icon }}</mat-icon>
                  {{ group.name }}
                  <span class="rounded-full bg-[#007979]/10 px-2 py-0.5 text-xs font-bold text-[#007979]">{{ group.resources.length }}</span>
                </h3>
                <!-- The same card as /resources (ResourceCardComponent), in the page's language. -->
                <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  @for (resource of group.resources; track resource.id) {
                    <app-resource-card
                      class="block min-w-0 max-w-full"
                      [resource]="resource"
                      [category]="shownCategories().get(resource.categoryId)"
                      [place]="cityOf(resource)"
                      [address]="addressOf(resource)"
                    />
                  }
                </div>
              </div>
            }
          }
        </section>

        <p class="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-200 pt-5 text-xs text-gray-600">
          <span class="inline-flex items-center gap-1">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] text-[#007979]">verified</mat-icon>{{ t().verifiedNote }}
          </span>
          <a routerLink="/resources" class="font-bold text-[#007979] hover:underline">{{ t().allResources }}</a>
        </p>
      </div>
    </div>
  `,
})
export class CameroonResourcesComponent {
  private readonly localization = inject(LocalizationService);
  private readonly country = inject(CountryService);
  private readonly seo = inject(SeoService);
  private readonly resourceService = inject(ResourceService);
  private readonly locationService = inject(LocationService);
  private readonly categoryService = inject(CategoryService);
  private readonly typeService = inject(ResourceTypeService);

  protected readonly t = computed(() => cameroonResourcesText(this.localization.language()));
  private readonly english = computed(() => isEnglish(this.localization.language()));

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  private readonly resources = signal<Resource[]>([]);
  private readonly types = signal<ResourceType[]>([]);
  private readonly categories = signal<Category[]>([]);
  private readonly places = signal<Map<string, Location>>(new Map());

  protected readonly query = signal('');
  protected readonly selectedType = signal<string | null>(null);
  protected readonly selectedArea = signal<string | null>(null);

  /** Published resources in Cameroon. */
  protected readonly cameroonResources = computed(() => {
    const places = this.places();
    return this.resources().filter(
      (resource) => resourceCountry(resource, resource.locationId ? places.get(resource.locationId) : null) === 'CM',
    );
  });

  private readonly categoryById = computed(() => new Map(this.categories().map((category) => [category.id ?? '', category])));

  /** The categories with their names in the page's language, for the cards. */
  protected readonly shownCategories = computed(
    () => new Map(this.categories().map((category) => [category.id ?? '', { ...category, name: this.categoryName(category) }])),
  );

  /** Every active type with its Cameroonian resources. */
  protected readonly groups = computed(() =>
    groupByType(
      this.cameroonResources(),
      this.types(),
      (type) => this.describeType(type),
      { name: this.english() ? 'Other' : 'Autres', description: '', icon: 'category' },
      (type) => type.slug in TYPE_NAMES,
    ),
  );

  /** Areas (categories) that have Cameroonian resources, by name. */
  protected readonly areas = computed(() => {
    const ids = new Set(this.cameroonResources().map((resource) => resource.categoryId));
    return [...ids]
      .map((id) => ({ id, name: this.categoryName(this.categoryById().get(id)) }))
      .filter((area) => area.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  });

  /** The groups and resources left after the type, area and search. */
  protected readonly shownGroups = computed(() => {
    const words = plain(this.query().trim()).split(/\s+/).filter(Boolean);
    const type = this.selectedType();
    const area = this.selectedArea();
    return this.groups()
      .filter((group) => type === null || group.id === type)
      .map((group) => ({
        ...group,
        resources: group.resources.filter(
          (resource) =>
            (area === null || resource.categoryId === area) &&
            words.every((word) => this.searchText(resource).includes(word)),
        ),
      }))
      .filter((group) => group.resources.length);
  });

  constructor() {
    this.country.useForVisit('CM');
    this.localization.useLanguageForVisit('fr');

    afterNextRender(() => void this.load());

    effect(() => {
      const text = this.t();
      this.seo.setPage({
        title: text.seoTitle,
        description: text.seoDescription,
        path: '/cm/ressources',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: text.title,
          description: text.seoDescription,
          url: 'https://zebron.org/cm/ressources',
          inLanguage: this.english() ? 'en' : 'fr',
          about: { '@type': 'Country', name: 'Cameroun' },
        },
      });
    });
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const [resources, types, categories, places] = await Promise.all([
        this.resourceService.getPublishedResources(),
        this.typeService.getAllResourceTypes(),
        this.categoryService.getActiveCategories().catch(() => [] as Category[]),
        this.locationService.getAllLocations().catch(() => [] as Location[]),
      ]);
      this.resources.set(resources);
      this.types.set(types);
      this.categories.set(categories);
      this.places.set(new Map(places.map((place) => [place.id ?? '', place])));
    } catch (error) {
      console.error('Cameroon resources: loading failed', error);
      this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected selectType(id: string | null): void {
    this.selectedType.set(this.selectedType() === id ? null : id);
  }

  protected toggleArea(id: string): void {
    this.selectedArea.set(this.selectedArea() === id ? null : id);
  }

  protected clearFilters(): void {
    this.query.set('');
    this.selectedType.set(null);
    this.selectedArea.set(null);
  }

  protected count(value: number): string {
    return value === 1 ? this.t().countOne : this.t().countMany.replace('{0}', String(value));
  }

  private areaName(resource: Resource): string {
    return this.categoryName(this.categoryById().get(resource.categoryId));
  }

  /** "Yaoundé" (the card's place): the place's city, else the area served. */
  protected cityOf(resource: Resource): string {
    return this.placeOf(resource)?.city || resource.serviceArea || '';
  }

  /** Street and city, for Directions; '' when the resource has no place. */
  protected addressOf(resource: Resource): string {
    const place = this.placeOf(resource);
    return place ? [place.address, place.city, place.country].filter(Boolean).join(', ') : '';
  }

  private placeOf(resource: Resource): Location | undefined {
    return resource.locationId ? this.places().get(resource.locationId) : undefined;
  }

  protected typeCard(active: boolean, enabled: boolean): string {
    const base = 'flex h-full flex-col items-start rounded-2xl border p-4 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007979]/50';
    if (!enabled) return `${base} cursor-default border-dashed border-gray-200 bg-white/60`;
    return active
      ? `${base} border-[#007979] bg-[#007979]/5 shadow-md ring-1 ring-[#007979]`
      : `${base} border-gray-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-[#007979]/50 hover:shadow-md`;
  }

  protected chip(active: boolean): string {
    const base = 'rounded-full border px-3 py-1 text-xs font-bold transition';
    return active ? `${base} border-[#007979] bg-[#007979] text-white` : `${base} border-gray-200 bg-white text-gray-700 hover:border-[#007979]`;
  }

  private describeType(type: ResourceType): { name: string; description: string; icon: string } {
    const french = this.english() ? undefined : TYPE_NAMES[type.slug];
    return {
      name: french?.name ?? type.name,
      description: french?.description ?? type.description ?? '',
      icon: TYPE_ICONS[type.slug] ?? 'category',
    };
  }

  private categoryName(category: Category | undefined): string {
    if (!category) return '';
    return (this.english() ? undefined : CATEGORY_NAMES[category.slug]) ?? category.name;
  }

  private searchText(resource: Resource): string {
    return plain(
      [resource.name, resource.description, ...(resource.tags ?? []), this.addressOf(resource), this.areaName(resource), resource.serviceArea ?? ''].join(' '),
    );
  }
}
