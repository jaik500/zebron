import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { AdminBackLinkComponent, AdminViewToolbarComponent, adminViewState } from '../../shared/admin-view';
import { RouterLink } from '@angular/router';

import { ResourceType } from '../../../../core/models/resource-type.model';
import { ResourceTypeStore } from '../../../resource-types/stores/resource-type.store';

import { HotToastService } from '@ngxpert/hot-toast';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
@Component({
  selector: 'app-resource-type-admin',
  // Below the fixed global header, like every page (mt-16).
  host: { class: 'block mt-16' },

  standalone: true,

  imports: [AdminViewToolbarComponent, AdminBackLinkComponent, FormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatCheckboxModule],

  template: `
    <!-- =====================================================
         ADMIN HEADER
         ===================================================== -->
    <header
      class="border-b border-gray-200
             bg-[#032D42]"
    >
      <div
        class="mx-auto flex max-w-7xl
               items-center justify-between
               gap-4 px-4 py-4
               sm:px-6
               lg:px-8"
      >
        <div>
          <p
            class="text-xs
                   font-semibold
                   uppercase
                   tracking-wider
                   text-[#7ED6D1]"
          >
            Resource type management
          </p>

          <h1
            class="text-xl
                   font-bold
                   text-white
                   sm:text-3xl"
          >
            Resource Types
          </h1>

          <p
            class="mt-1
                   text-sm
                   text-white/80"
          >
            Create and manage resource types used across Zebron.
          </p>
        </div>

        <a
          routerLink="/admin"
          class="shrink-0
                 rounded-lg
                 border
                 border-gray-300
                 bg-white
                 px-3
                 py-2
                 text-sm
                 font-semibold
                 text-gray-700
                 transition
                 hover:border-[#032D42]
                 hover:text-[#032D42]"
        >
          Admin Dashboard
        </a>
      </div>
    </header>

    <!-- =====================================================
         MAIN
         ===================================================== -->
    <main
      class="min-h-screen
             bg-gray-50"
    >
      <div
        class="mx-auto
               max-w-7xl
               px-4
               py-6
               sm:px-6
               lg:px-8"
      >
        <div
          class="grid
                 gap-6
                 lg:grid-cols-3"
        >
          <!-- =================================================
               CREATE / EDIT
               ================================================= -->
@if (viewState.showForm()) {
          <section
            [class]="viewState.layout() === 'split' ? 'rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-2' : 'rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-3'"
          >
              @if (viewState.layout() !== 'split') {
                <div class="px-5 pt-4 sm:px-6"><app-admin-back-link label="Back to resource types" (back)="cancelEdit()" /></div>
              }
            <div
              class="border-b
                     border-gray-100
                     px-5
                     py-4
                     sm:px-6"
            >
              <p
                class="text-xs
                       font-semibold
                       uppercase
                       tracking-wider
                       text-[#007979]"
              >
                {{ editingId() ? 'Edit resource type' : 'Create resource type' }}
              </p>

              <h2
                class="mt-1
                       text-lg
                       font-semibold
                       text-[#032D42]"
              >
                {{ editingId() ? 'Update Resource Type' : 'Add a New Resource Type' }}
              </h2>

              <p
                class="mt-1
                       text-sm
                       text-gray-500"
              >
                Define how resources are classified across Zebron.
              </p>
            </div>

            <form
              (ngSubmit)="saveResourceType()"
              class="space-y-5
                     p-5
                     sm:p-6"
            >
              <!-- Name -->
              <div>
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>Enter resource type name</mat-label>
                  <input matInput
                  id="resource-type-name"
                  name="name"
                  type="text"
                  [(ngModel)]="form.name"
                  (ngModelChange)="generateSlug($event)"
                  placeholder="Enter resource type name"
                  required
                />
                </mat-form-field>
              </div>

              <!-- Slug -->
              <div>

                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>Slug</mat-label>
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
                  Generated automatically from the resource type name.
                </p>
              </div>

              <!-- Description -->
              <div>

                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>Description</mat-label>
                  <textarea matInput
                  id="resource-type-description"
                  name="description"
                  rows="4"
                  [(ngModel)]="form.description"
                  placeholder="Describe the types of resources that belong here..."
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
                        Active
                      </span>

                      <span
                        class="block
                               text-xs
                               text-gray-500"
                      >
                        Available for resource selection.
                      </span>
                    </span></mat-checkbox>
                </div>

                <div>

                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>Sort Order</mat-label>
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
                  Clear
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
                    Saving...
                  } @else {
                    {{ editingId() ? 'Update Resource Type' : 'Create Resource Type' }}
                  }
                </button>
              </div>
            </form>
          </section>

}
          <!-- =================================================
               DIRECTORY
               ================================================= -->
@if (viewState.showList()) {
          <aside
            [class]="viewState.layout() === 'split' ? 'lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto' : 'lg:col-span-3'"
          >
            <section
              class="overflow-hidden
                     rounded-2xl
                     border
                     border-gray-200
                     bg-white
                     shadow-sm"
            >
              <div
                class="border-b
                       border-gray-200
                       bg-gray-50
                       px-5
                       py-4"
              >
                <div
                  class="flex
                         items-start
                         justify-between
                         gap-3"
                >
                  <div>
                    <p
                      class="text-xs
                             font-semibold
                             uppercase
                             tracking-wider
                             text-[#007979]"
                    >
                      Directory
                    </p>

                    <h2
                      class="mt-1
                             text-lg
                             font-semibold
                             text-[#032D42]"
                    >
                      Existing resource types
                    </h2>

                    <p
                      class="mt-1
                             text-sm
                             leading-5
                             text-gray-500"
                    >
                      Select a resource type to edit or delete it.
                    </p>
                  </div>

                  @if (!loading()) {
                    <span
                      class="shrink-0
                             rounded-full
                             bg-[#007979]/10
                             px-2.5
                             py-1
                             text-xs
                             font-bold
                             text-[#007979]"
                    >
                      {{ resourceTypes().length }}
                    </span>
                  }
                </div>
              </div>


              <!-- Search, display preference and Create -->
              <div class="border-b border-gray-100 p-4">
                <app-admin-view-toolbar
                  [state]="viewState"
                  placeholder="Search resource types"
                  createLabel="Create Resource Type"
                  [shown]="filteredResourceTypes().length"
                  [total]="resourceTypes().length"
                  (create)="startCreate()"
                ></app-admin-view-toolbar>
              </div>

              <!-- List -->
              <div
                class="p-4"
              >
                @if (loading()) {
                  <div
                    class="py-8
                           text-center
                           text-sm
                           text-gray-500"
                  >
                    Loading resource types...
                  </div>
                } @else if (filteredResourceTypes().length === 0) {
                  <div
                    class="rounded-xl
                           border
                           border-dashed
                           border-gray-300
                           p-6
                           text-center"
                  >
                    <p
                      class="text-sm
                             font-semibold
                             text-gray-700"
                    >
                      @if (searchTerm()) {
                        No matching resource types
                      } @else {
                        No resource types yet
                      }
                    </p>
                  </div>
                } @else {
                  <div [class]="viewState.layout() === 'cards' ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3'">
                    @for (type of filteredResourceTypes(); track type.id) {
                      <article
                        class="rounded-xl
                               border
                               border-gray-200
                               p-4
                               transition
                               hover:border-[#007979]/30
                               hover:shadow-sm"
                      >
                        <div
                          class="flex
                                 items-start
                                 gap-3"
                        >
                          <div
                            class="flex
                                   h-9
                                   w-9
                                   shrink-0
                                   items-center
                                   justify-center
                                   rounded-lg
                                   bg-[#007979]/10
                                   text-[#007979]"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.8"
                              class="h-5 w-5"
                              aria-hidden="true"
                            >
                              <rect x="4" y="4" width="16" height="16" rx="2" />

                              <path stroke-linecap="round" d="M8 9h8M8 13h8M8 17h5" />
                            </svg>
                          </div>

                          <div
                            class="min-w-0
                                   flex-1"
                          >
                            <div
                              class="flex
                                     items-start
                                     justify-between
                                     gap-2"
                            >
                              <h3
                                class="font-semibold
                                       text-[#032D42]"
                              >
                                {{ type.name }}
                              </h3>

                              <span
                                class="shrink-0
                                       rounded-full
                                       px-2
                                       py-0.5
                                       text-[10px]
                                       font-semibold"
                                [class.bg-green-50]="type.active"
                                [class.text-green-700]="type.active"
                                [class.bg-gray-100]="!type.active"
                                [class.text-gray-500]="!type.active"
                              >
                                {{ type.active ? 'Active' : 'Inactive' }}
                              </span>
                            </div>

                            <p
                              class="mt-0.5
                                     text-xs
                                     text-gray-400"
                            >
                              {{ type.slug }}
                            </p>

                            @if (type.description) {
                              <p
                                class="mt-2
                                       text-sm
                                       leading-5
                                       text-gray-600"
                              >
                                {{ type.description }}
                              </p>
                            }

                            <div
                              class="mt-3
                                     flex
                                     items-center
                                     gap-2"
                            >
                              <button
                                type="button"
                                (click)="editResourceType(type)"
                                class="rounded-lg
                                       bg-[#007979]/10
                                       px-3
                                       py-1.5
                                       text-xs
                                       font-semibold
                                       text-[#007979]
                                       hover:bg-[#007979]
                                       hover:text-white"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                (click)="deleteResourceType(type)"
                                class="rounded-lg
                                       px-3
                                       py-1.5
                                       text-xs
                                       font-semibold
                                       text-red-600
                                       hover:bg-red-50"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    }
                  </div>
                }
              </div>
            </section>
          </aside>
            }
        </div>
      </div>
    </main>
  `,
})
export class ResourceTypeAdminComponent implements OnInit {
  private readonly resourceTypeStore =
  inject(ResourceTypeStore);

  private readonly toast = inject(HotToastService);

  protected readonly resourceTypes =
  this.resourceTypeStore.resourceTypes;

  protected readonly loading = signal(false);

  protected readonly saving = signal(false);


  // =========================================================
  // Views (list / form) and display preference
  // =========================================================

  protected readonly viewState = adminViewState('resourceTypes');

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
    const search = this.searchTerm().trim().toLowerCase();

    if (!search) {
      return this.resourceTypes();
    }

    return this.resourceTypes().filter(
      (type) =>
        type.name.toLowerCase().includes(search) ||
        type.slug.toLowerCase().includes(search) ||
        type.description?.toLowerCase().includes(search),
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

  protected onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.searchTerm.set(input.value);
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

    const confirmed = window.confirm(`Delete the resource type "${type.name}"?`);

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
