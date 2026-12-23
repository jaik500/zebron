import { ChangeDetectorRef, Component, OnInit, computed, inject, signal } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ADMIN_LAYOUT_OPTIONS, AdminBackLinkComponent, AdminLayoutSwitchComponent, adminViewState } from '../../shared/admin-view';

import { ResourceType } from '../../../../core/models/resource-type.model';
import { ResourceTypeStore } from '../../../resource-types/stores/resource-type.store';

import { HotToastService } from '@ngxpert/hot-toast';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
@Component({
  selector: 'app-resource-type-admin',
  // Below the fixed global header, like every page (mt-16).
  host: { class: 'block mt-16' },

  standalone: true,

  imports: [AdminLayoutSwitchComponent, AdminBackLinkComponent, FormsModule, MatFormFieldModule, MatInputModule, MatCheckboxModule, MatExpansionModule, MatIconModule, MatMenuModule, TranslatePipe],

  template: `
    <!-- Same layout as Admin → Organizations -->
    <div class="min-h-screen bg-gray-50">
      <header class="border-b border-gray-200 bg-[#007979]">
        <div class="mx-auto flex items-center justify-between gap-4 px-2 py-1 sm:px-4">
          <p class="text-sm text-white/80">
            <span class="sm:hidden">{{ 'Manage resource types' | t }}</span>
            <span class="hidden sm:inline">{{ 'Create and manage the types that classify the resources on Zebron.' | t }}</span>
          </p>

          <!-- Phones: the search opens under the bar; Create and the display preference live in the menu -->
          <button
            type="button"
            (click)="toggleSearch(phoneSearch)"
            [attr.aria-expanded]="searchOpen()"
            aria-controls="resource-types-phone-search"
            [attr.aria-label]="(searchOpen() ? 'Hide search' : 'Search resource types') | t"
            data-testid="resource-types-search"
            class="ml-auto -mr-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 sm:hidden"
          >
            <mat-icon aria-hidden="true">{{ searchOpen() ? 'search_off' : 'search' }}</mat-icon>
          </button>
          <button
            type="button"
            [matMenuTriggerFor]="pageMenu"
            [attr.aria-label]="'More options' | t"
            data-testid="resource-types-menu"
            class="-mr-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 sm:hidden"
          >
            <mat-icon aria-hidden="true">more_vert</mat-icon>
          </button>
          <mat-menu #pageMenu="matMenu" xPosition="before">
            <button mat-menu-item type="button" (click)="startCreate()">
              <mat-icon aria-hidden="true">add</mat-icon>
              <span>{{ 'Create resource type' | t }}</span>
            </button>
            <button mat-menu-item type="button" [matMenuTriggerFor]="viewMenu">
              <mat-icon aria-hidden="true">visibility</mat-icon>
              <span>{{ 'View' | t }}</span>
            </button>
          </mat-menu>
          <mat-menu #viewMenu="matMenu">
            @for (option of layoutOptions; track option.key) {
              <button mat-menu-item type="button" role="menuitemradio" [attr.aria-checked]="viewState.layout() === option.key" (click)="viewState.setLayout(option.key)">
                <mat-icon aria-hidden="true">{{ viewState.layout() === option.key ? 'check' : option.icon }}</mat-icon>
                <span>{{ option.label | t }}</span>
              </button>
            }
          </mat-menu>
        </div>

        <div id="resource-types-phone-search" class="px-2 pb-2 sm:hidden" [class.hidden]="!searchOpen()">
          <input
            #phoneSearch
            type="search"
            enterkeyhint="search"
            class="h-10 w-full rounded-lg border border-white/40 bg-white px-3 text-sm text-gray-900 outline-none focus:ring-4 focus:ring-white/30"
            [placeholder]="'Search by name or description' | t"
            [attr.aria-label]="'Search resource types' | t"
            [value]="searchTerm()"
            (input)="searchTerm.set(phoneSearch.value)"
            (keydown.enter)="phoneSearch.blur()"
            (keydown.escape)="toggleSearch(phoneSearch)"
          />
        </div>
      </header>

      <main class="p-0 sm:p-2">
        <section class="border-gray-200 bg-white sm:rounded-xl sm:border sm:shadow-sm">
          <div class="grid gap-0 lg:grid-cols-3">
            @if (viewState.showForm()) {
              <div [class]="viewState.layout() === 'split' ? 'p-4 sm:p-6 lg:col-span-2' : 'mx-auto w-full max-w-6xl px-2 py-3 sm:p-6 lg:col-span-3'">
                @if (viewState.layout() !== 'split') {
                  <app-admin-back-link [label]="'Back to resource types' | t" (back)="cancelEdit()" />
                }
                <div class="flex flex-col gap-1 border-b border-gray-200 pb-5">
                  <p class="text-xs font-semibold uppercase tracking-wide text-[#007979]">
                    {{ (editingId() ? 'Edit resource type' : 'New resource type') | t }}
                  </p>
                  <h2 class="text-xl font-semibold text-[#032D42]">
                    {{ (editingId() ? 'Update resource type' : 'Create resource type') | t }}
                  </h2>
                  <p class="text-sm text-gray-500">{{ 'Visitors filter Resources by these types, and every resource has one.' | t }}</p>
                </div>

            <form
              (ngSubmit)="saveResourceType()"
              class="mt-5 space-y-5"
            >
              <!-- Name -->
              <div>
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Enter resource type name' | t }}</mat-label>
                  <input matInput
                  id="resource-type-name"
                  name="name"
                  type="text"
                  [(ngModel)]="form.name"
                  (ngModelChange)="generateSlug($event)"
                  [placeholder]="'Enter resource type name' | t"
                  required
                />
                </mat-form-field>
              </div>

              <!-- Slug -->
              <div>

                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Slug' | t }}</mat-label>
                  <input matInput
                  id="resource-type-slug"
                  name="slug"
                  type="text"
                  [(ngModel)]="form.slug"
                  readonly
                />
                </mat-form-field>

                <p
                  class="mt-1
         text-xs
         text-gray-500"
                >
                  {{ 'Generated automatically from the resource type name.' | t }}
                </p>
              </div>

              <!-- Description -->
              <div>

                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Description' | t }}</mat-label>
                  <textarea matInput
                  id="resource-type-description"
                  name="description"
                  rows="4"
                  [(ngModel)]="form.description"
                  [placeholder]="'Describe the types of resources that belong here...' | t"
                ></textarea>
                </mat-form-field>
              </div>

              <!-- Active / Sort order -->
              <div
                class="grid
                       gap-4
                       sm:grid-cols-2"
              >
                <div
                  class="rounded-xl
                         border
                         border-gray-200
                         p-4"
                >
                  <mat-checkbox class="zb-checkbox--top" name="active" [(ngModel)]="form.active"><span>
                      <span
                        class="block
                               text-sm
                               font-semibold
                               text-[#032D42]"
                      >
                        {{ 'Active' | t }}
                      </span>

                      <span
                        class="block
                               text-xs
                               text-gray-500"
                      >
                        {{ 'Available for resource selection.' | t }}
                      </span>
                    </span></mat-checkbox>
                </div>

                <div>

                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>{{ 'Sort Order' | t }}</mat-label>
                    <input matInput
                    id="resource-type-sort"
                    name="sortOrder"
                    type="number" inputmode="decimal"
                    min="0"
                    [(ngModel)]="form.sortOrder"
                  />
                  </mat-form-field>
                </div>
              </div>

              <!-- Actions -->
              <div
                class="flex
                       flex-col-reverse
                       gap-3
                       border-t
                       border-gray-100
                       pt-5
                       sm:flex-row
                       sm:justify-end"
              >
                <button
                  type="button"
                  (click)="clearForm()"
                  [disabled]="saving()"
                  class="rounded-lg
                         border
                         border-gray-300
                         bg-white
                         px-4
                         py-2.5
                         text-sm
                         font-semibold
                         text-gray-700
                         hover:bg-gray-50
                         disabled:opacity-50"
                >
                  {{ 'Clear' | t }}
                </button>

                <button
                  type="submit"
                  [disabled]="saving()"
                  class="rounded-lg
                         bg-[#007979]
                         px-5
                         py-2.5
                         text-sm
                         font-semibold
                         text-white
                         hover:bg-[#032D42]
                         disabled:opacity-50"
                >
                  @if (saving()) {
                    {{ 'Saving...' | t }}
                  } @else {
                    {{ (editingId() ? 'Update Resource Type' : 'Create Resource Type') | t }}
                  }
                </button>
              </div>
            </form>
              </div>
            }

            @if (viewState.showList()) {
              <div [class]="viewState.layout() === 'split' ? 'border-t border-gray-200 px-2 py-3 sm:p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto lg:border-l lg:border-t-0' : 'px-2 py-3 sm:p-3 lg:col-span-3'">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wide text-[#007979]">{{ 'Directory' | t }}</p>
                    <h2 class="mt-1 text-xl font-semibold text-[#032D42]">{{ 'Existing resource types' | t }}</h2>
                    <p class="mt-1 hidden text-sm text-gray-500 sm:block">{{ 'Expand a resource type to view, edit or delete it.' | t }}</p>
                  </div>

                  @if (viewState.layout() !== 'split') {
                    <button
                      type="button"
                      (click)="startCreate()"
                      class="ml-auto hidden shrink-0 items-center gap-1.5 rounded-lg bg-[#032D42] px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#032D42]/90 sm:inline-flex"
                    >
                      <mat-icon class="!h-5 !w-5 !text-[18px]" aria-hidden="true">add</mat-icon>
                      <span>{{ 'Create Resource Type' | t }}</span>
                    </button>
                  }

                  @if (!loading()) {
                    <span class="inline-flex min-w-7 items-center justify-center rounded-full bg-white px-2 py-1 text-xs font-semibold text-gray-600 shadow-sm ring-1 ring-gray-200">{{ resourceTypes().length }}</span>
                  }
                </div>

                <!-- Search, status filter and display preference -->
                <div class="mt-4 flex flex-wrap items-center gap-2">
                  <div [class]="viewState.layout() === 'split' ? 'relative hidden w-full min-w-0 sm:block' : 'relative hidden w-full min-w-0 sm:block sm:max-w-56 lg:max-w-md'">
                    <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-gray-400" aria-hidden="true">search</mat-icon>
                    <input
                      #typeSearch
                      type="search"
                      class="h-10 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-2 text-sm outline-none placeholder:text-ellipsis focus:border-[#007979] focus:ring-4 focus:ring-[#007979]/15"
                      [placeholder]="'Search by name or description' | t"
                      [attr.aria-label]="'Search resource types' | t"
                      [value]="searchTerm()"
                      (input)="searchTerm.set(typeSearch.value)"
                      (keydown.escape)="searchTerm.set('')"
                    />
                  </div>

                  <select
                    class="h-10 w-full min-w-0 truncate rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#007979] sm:w-auto"
                    [attr.aria-label]="'Filter by status' | t"
                    [value]="statusFilter()"
                    (change)="statusFilter.set($any($event.target).value)"
                  >
                    <option value="">{{ 'All statuses' | t }}</option>
                    <option value="active">{{ 'Active' | t }}</option>
                    <option value="inactive">{{ 'Inactive' | t }}</option>
                  </select>

                  <app-admin-layout-switch class="hidden sm:ml-auto sm:block" [state]="viewState" />
                </div>

                @if (loading()) {
                  <div class="mt-5 rounded-xl border border-gray-200 bg-white p-5">
                    <p class="text-sm text-gray-500">{{ 'Loading resource types...' | t }}</p>
                  </div>
                } @else if (resourceTypes().length === 0) {
                  <div class="mt-5 rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center">
                    <p class="text-sm font-medium text-gray-700">{{ 'No resource types yet' | t }}</p>
                    <p class="mt-1 text-xs text-gray-500">{{ 'Use Create Resource Type to add the first one.' | t }}</p>
                  </div>
                } @else if (filteredResourceTypes().length === 0) {
                  <div class="mt-5 rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center">
                    <p class="text-sm font-medium text-gray-700">{{ 'No matching resource types' | t }}</p>
                    <button type="button" class="mt-2 text-sm font-medium text-[#007979] hover:underline" (click)="clearFilters()">{{ 'Clear filters' | t }}</button>
                  </div>
                } @else {
                  <div
                    [class]="viewState.layout() === 'cards'
                      ? 'mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      : 'mt-5 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm'"
                  >
                    @for (type of filteredResourceTypes(); track type.id) {
                      <div [class]="viewState.layout() === 'cards' ? 'min-w-0' : 'border-b border-gray-200 last:border-b-0'" data-testid="resource-type">
                        <mat-expansion-panel
                          [expanded]="viewState.layout() === 'cards' || viewState.expandedId() === type.id"
                          (opened)="viewState.expandedId.set(type.id ?? null)"
                          class="!overflow-hidden !rounded-xl !border !border-gray-200 !bg-white !shadow-none [&.mat-expanded]:!bg-white [&_.mat-expansion-panel-body]:!px-3 [&_.mat-expansion-panel-body]:!pb-3"
                        >
                          <mat-expansion-panel-header class="!bg-gray-50 !px-3 [&.mat-expanded]:!bg-white">
                            <mat-panel-title class="!mr-3 !min-w-0">
                              <span class="truncate text-sm font-semibold text-gray-900">{{ type.name }}</span>
                            </mat-panel-title>
                            <mat-panel-description class="!mr-2 !flex-grow-0 !items-center">
                              <span
                                class="shrink-0 rounded-full px-2 py-1 text-xs font-medium"
                                [class.bg-green-100]="type.active"
                                [class.text-green-700]="type.active"
                                [class.bg-gray-100]="!type.active"
                                [class.text-gray-600]="!type.active"
                              >{{ (type.active ? 'Active' : 'Inactive') | t }}</span>
                            </mat-panel-description>
                          </mat-expansion-panel-header>

                          @if (type.description) {
                            <p class="text-sm leading-5 text-gray-600">{{ type.description }}</p>
                          }
                          <p class="mt-1 text-xs text-gray-500">{{ type.slug }}</p>

                          <div class="mt-4 flex flex-wrap justify-end gap-1.5 max-sm:[&>*]:grow max-sm:[&>*]:justify-center">
                            <button
                              type="button"
                              (click)="editResourceType(type)"
                              [disabled]="saving()"
                              class="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:border-[#007979]/40 hover:bg-[#007979]/5 disabled:opacity-50"
                            >
                              {{ 'View/Edit' | t }}
                            </button>
                            <button
                              type="button"
                              (click)="deleteResourceType(type)"
                              [disabled]="saving()"
                              class="rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              {{ 'Delete' | t }}
                            </button>
                          </div>
                        </mat-expansion-panel>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        </section>
      </main>
    </div>
  `,
})
export class ResourceTypeAdminComponent implements OnInit {
  private readonly resourceTypeStore =
  inject(ResourceTypeStore);

  private readonly toast = inject(HotToastService);

  private readonly confirmation = inject(ConfirmationService);

  private readonly changes = inject(ChangeDetectorRef);

  private readonly i18n = inject(I18nService);

  protected readonly resourceTypes =
  this.resourceTypeStore.resourceTypes;

  protected readonly loading = signal(false);

  protected readonly saving = signal(false);


  // =========================================================
  // Views (list / form) and display preference
  // =========================================================

  protected readonly viewState = adminViewState('resourceTypes');

  protected readonly layoutOptions = ADMIN_LAYOUT_OPTIONS;

  /** Phones: the search under the page bar. */
  protected readonly searchOpen = signal(false);

  /** '' (all), 'active' or 'inactive'. */
  protected readonly statusFilter = signal('');

  /** Phones: show the search and put the cursor in it; hiding it clears it, so no filter stays on unseen. */
  protected toggleSearch(input: HTMLInputElement): void {
    const open = !this.searchOpen();
    this.searchOpen.set(open);
    if (!open) this.searchTerm.set('');
    // Shown now, so the focus happens within the tap (iPhones only open the keyboard then).
    this.changes.detectChanges();
    if (open) input.focus();
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('');
  }

  /** "Create": an empty form. */
  protected startCreate(): void {
    this.clearForm();
    this.viewState.openForm();
  }

  /** Search text (shared with the toolbar). */
  protected readonly searchTerm = this.viewState.search;

  protected readonly editingId = signal<string | null>(null);

  protected form: Partial<ResourceType> = this.emptyForm();

  protected readonly filteredResourceTypes = computed(() => {
    const status = this.statusFilter();

    return this.resourceTypes().filter(
      (type) => (!status || type.active === (status === 'active')) && this.viewState.matches(type.name, type.slug, type.description),
    );
  });

  async ngOnInit(): Promise<void> {
    await this.loadResourceTypes();
  }

  private async loadResourceTypes(): Promise<void> {
    this.loading.set(true);

    try {
      await this.resourceTypeStore.loadResourceTypes();

    } catch (error) {
      console.error('Failed to load resource types:', error);

      this.toast.error('Unable to load resource types.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async saveResourceType(): Promise<void> {
    const name = this.form.name?.trim() || '';

    const slug = this.form.slug?.trim() || '';

    if (!name || !slug) {
      this.toast.error('Name and slug are required.');

      return;
    }

    if (this.saving()) {
      return;
    }

    this.saving.set(true);

    try {
      const resourceType: ResourceType = {
        name,

        slug,

        description: this.form.description?.trim() || '',

        active: this.form.active ?? true,

        sortOrder: Number(this.form.sortOrder ?? 0),
      };

      const id = this.editingId();

      if (id) {
        await this.resourceTypeStore.updateResourceType(id, resourceType);

        this.toast.success('Resource type updated successfully.');
      } else {
        await this.resourceTypeStore.createResourceType(resourceType);

        this.toast.success('Resource type created successfully.');
      }

      this.clearForm();
      this.viewState.backToList();

      await this.loadResourceTypes();
    } catch (error) {
      console.error('Failed to save resource type:', error);

      this.toast.error('Unable to save resource type.');
    } finally {
      this.saving.set(false);
    }
  }

  protected editResourceType(type: ResourceType): void {
    if (!type.id) {
      return;
    }

    this.editingId.set(type.id);
    this.viewState.openForm();

    this.form = {
      name: type.name,

      slug: type.slug,

      description: type.description || '',

      active: type.active,

      sortOrder: type.sortOrder,
    };

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  protected cancelEdit(): void {
    this.clearForm();
    this.viewState.backToList();
  }

  protected async deleteResourceType(type: ResourceType): Promise<void> {
    if (!type.id) {
      return;
    }

    const confirmed = await this.confirmation.confirm({
      title: this.i18n.t('Delete "{0}"?', [type.name]),
      message: 'It disappears from the Type filter, and its resources stay without a type visitors can choose. To hide it for now, edit it and switch off Active instead.',
      confirmText: 'Delete',
      cancelText: 'Keep it',
      destructive: true,
    });

    if (!confirmed) {
      return;
    }

    try {
      await this.resourceTypeStore.deleteResourceType(type.id);

      if (this.editingId() === type.id) {
        this.clearForm();
      }

      this.toast.success('Resource type deleted successfully.');

      await this.loadResourceTypes();
    } catch (error) {
      console.error('Failed to delete resource type:', error);

      this.toast.error('Unable to delete resource type.');
    }
  }

  protected clearForm(): void {
    this.form = this.emptyForm();

    this.editingId.set(null);
  }

  private emptyForm(): Partial<ResourceType> {
    return {
      name: '',

      slug: '',

      description: '',

      active: true,

      sortOrder: 0,
    };
  }

  protected generateSlug(name: string): void {
    if (this.editingId()) {
      return;
    }

    this.form.slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
