import { Component, computed, DestroyRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { serverTimestamp } from 'firebase/firestore';
import { ADMIN_LAYOUT_OPTIONS, AdminBackLinkComponent, adminViewState } from '../../shared/admin-view';
import { NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';

import { Resource, ResourceStatus } from '../../../../core/models/resource.model';
import { ResourceType } from '../../../../core/models/resource-type.model';
import { Category } from '../../../../core/models/category.model';
import { Location } from '../../../../core/models/location.model';

import { ResourceStore } from '../../../resources/stores/resource.store';
import { CategoryStore } from '../../../categories/stores/category.store';
import { LocationStore } from '../../../locations/stores/location.store';
import { ResourceTypeStore } from '../../../resource-types/stores/resource-type.store';
import { AuthService } from '../../../../core/services/auth.service';
import { HotToastService } from '@ngxpert/hot-toast';

import { DeleteConfirmationComponent } from '../../../../shared/components/delete-confirmation/delete-confirmation';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { BootcampProgramsEditorComponent } from '../../../bootcamps/bootcamp-programs-editor.component';
import { resourceKind } from '../../../resources/resource-kinds';
import { ResourceFormProfile, resourceFormProfile } from '../../../resources/resource-form-profile';
import { AvailabilityDay } from '../../../../core/models/availability.model';
import { PageTitleService } from '../../../../core/services/page-title.service';
import { AiService } from '../../../../core/services/ai.service';
import { AiResourceFinderComponent } from './ai-resource-finder.component';
import { ReviewState, reviewState } from '../../../resources/resource-review';
import { ResourceReportService } from '../../../resources/resource-report.service';
import { ResourceReportsPanelComponent } from './resource-reports-panel.component';
import { ZbSelectComponent, ZbSelectOption } from '../../../../shared/components/zb-select/zb-select.component';
import { LIST_FILTER, ListFilter } from '../../../../shared/list-filter';
import { resourceCountry } from '../../../../core/country/country';
import { CountryService } from '../../../../core/country/country.service';
type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

interface DayHours {
  open: boolean;
  openTime: string;
  closeTime: string;
}

/** Status colours in the status filter. */
const STATUS_DOTS: Record<string, string> = { draft: '#94a3b8', pending: '#f59e0b', published: '#10b981', archived: '#cbd5e1' };

const DAYS: { key: DayKey; label: string }[] = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

/** The opening hours of a resource as form rows (new resources: all closed, 9–5). */
function hoursFrom(availability: Resource['availability']): Record<DayKey, DayHours> {
  const rows = {} as Record<DayKey, DayHours>;
  for (const day of DAYS) {
    const value = availability?.[day.key];
    rows[day.key] = {
      open: value?.open ?? false,
      openTime: value?.openTime ?? '09:00',
      closeTime: value?.closeTime ?? '17:00',
    };
  }
  return rows;
}

@Component({
  selector: 'app-resource-admin',
  // Show matching / Filter out (shared/list-filter): filter buttons on status, category, type, city and verification.
  providers: [ListFilter],
  standalone: true,
  imports: [AdminBackLinkComponent, NgClass, FormsModule, RouterLink, MatIconModule, MatDividerModule, MatMenuModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule, BootcampProgramsEditorComponent, AiResourceFinderComponent, ResourceReportsPanelComponent, ZbSelectComponent, ...LIST_FILTER],
  template: `
    <!-- overflow-x-clip: nothing can push the page sideways on phones (clip, not
         hidden, so the sticky list in split view keeps working). -->
    <div class="min-h-screen overflow-x-clip bg-gray-50">
      <!-- Header -->
      <!-- <div class="mb-2">
        <a routerLink="/admin" class="text-sm text-gray-600 transition hover:text-gray-900">
          ← Admin Dashboard
        </a>
      </div> -->
      <!-- Page header: breadcrumbs, search (phones: toggled by the search icon) and actions -->
      <header class="mt-16 bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:px-6 lg:px-8">
          <nav class="flex min-w-0 flex-1 items-center gap-1 text-sm sm:flex-none" aria-label="Breadcrumb">
            <a routerLink="/admin" class="shrink-0 text-white/80 hover:text-white hover:underline">Admin</a>
            <mat-icon class="!h-4 !w-4 shrink-0 !text-[16px] text-white/60" aria-hidden="true">chevron_right</mat-icon>
            <span class="truncate font-semibold" aria-current="page">Resources</span>
          </nav>

          <!-- Search: in the header on tablets and desktops; on phones, on its own line when opened -->
          <div
            class="order-last w-full sm:order-none sm:mx-auto sm:w-auto sm:max-w-md sm:flex-1"
            [ngClass]="{ 'max-sm:hidden': !mobileSearchOpen() }"
          >
            <mat-form-field appearance="outline" class="zb-field zb-field--flush zb-search" subscriptSizing="dynamic">
              <mat-label>Search resources</mat-label>
              <mat-icon matPrefix aria-hidden="true">search</mat-icon>
              <input
                matInput
                id="resource-search"
                type="search"
                autocomplete="off"
                placeholder="Search resources"
                [value]="searchTerm()"
                (input)="onSearch($event)"
                (keydown.escape)="clearSearch()"
              />
              <span matSuffix class="flex items-center gap-1 pr-1 text-xs text-slate-400">
                {{ filteredResources().length }} / {{ resources().length }}
                @if (searchTerm()) {
                  <button
                    type="button"
                    (click)="clearSearch()"
                    class="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Clear search"
                    title="Clear search"
                  >
                    <mat-icon>close</mat-icon>
                  </button>
                }
              </span>
            </mat-form-field>
          </div>

          <!-- Phones: show or hide the search bar -->
          <button
            type="button"
            (click)="mobileSearchOpen.set(!mobileSearchOpen())"
            aria-controls="resource-search"
            [attr.aria-expanded]="mobileSearchOpen()"
            class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white sm:hidden"
            [ngClass]="{ 'bg-white/15': mobileSearchOpen() }"
            [attr.aria-label]="mobileSearchOpen() ? 'Hide search' : 'Search'"
            [title]="mobileSearchOpen() ? 'Hide search' : 'Search'"
          >
            <mat-icon aria-hidden="true">{{ mobileSearchOpen() ? 'search_off' : 'search' }}</mat-icon>
          </button>

          <!-- =====================================================
     Admin Header Actions
     Desktop:
       Admin Dashboard + 3-dot menu

     Mobile:
       3-dot menu only
     ===================================================== -->
          <div
            class="flex shrink-0
         items-center
         gap-2"
          >
            <!-- Admin Dashboard
       Hidden on mobile -->
            <a
              routerLink="/admin"
              class="hidden h-9 items-center rounded-lg border border-white/30 px-3 text-sm font-semibold text-white/90 transition hover:bg-white/15 hover:text-white lg:inline-flex"
            >
              Admin Dashboard
            </a>

            <!-- =====================================================
       Admin Navigation Menu
       ===================================================== -->
            <button
              type="button"
              [matMenuTriggerFor]="adminMenu"
              aria-label="View options and navigation"
              class="flex
           h-9
           w-9
           shrink-0
           items-center
           justify-center
           rounded-full
           text-white
           transition
           hover:bg-white/10
           focus:outline-none
           focus:ring-2
           focus:ring-white/30"
            >
              <mat-icon aria-hidden="true" class="!m-0 !h-6 !w-6 !text-[26px]">
                more_vert
              </mat-icon>
            </button>
          </div>

          <mat-menu #adminMenu="matMenu" xPosition="before" yPosition="below">
            <!-- View: opens a submenu with List, Cards and Split -->
            <button mat-menu-item type="button" [matMenuTriggerFor]="viewMenu">
              <mat-icon>{{ currentLayout().icon }}</mat-icon>
              <span>View: {{ currentLayout().label }}</span>
            </button>

            <mat-divider></mat-divider>

            <!-- Home -->
            <button mat-menu-item routerLink="/">
              <mat-icon>home</mat-icon>
              <span>Home</span>
            </button>

            <!-- Dashboard -->
            <button mat-menu-item routerLink="/admin">
              <mat-icon>dashboard</mat-icon>
              <span>Dashboard</span>
            </button>

            <!-- Topics -->
            <button mat-menu-item routerLink="/admin/topics">
              <mat-icon>topic</mat-icon>
              <span>Topics</span>
            </button>

            <!-- Categories -->
            <button mat-menu-item routerLink="/admin/categories">
              <mat-icon>category</mat-icon>
              <span>Categories</span>
            </button>

            <!-- Submissions -->
            <button mat-menu-item routerLink="/admin/submissions">
              <mat-icon>assignment</mat-icon>
              <span>Submissions</span>
            </button>

            <!-- Users -->
            <button mat-menu-item routerLink="/admin/users">
              <mat-icon>group</mat-icon>
              <span>Users</span>
            </button>

            <!-- Resource Types -->
            <button mat-menu-item routerLink="/admin/resource-types">
              <mat-icon>list_alt</mat-icon>
              <span>Resource Types</span>
            </button>

            <!-- Locations -->
            <button mat-menu-item routerLink="/admin/locations">
              <mat-icon>location_on</mat-icon>
              <span>Locations</span>
            </button>

            <!-- Mailbox -->
            <button mat-menu-item routerLink="/admin/contact">
              <mat-icon>mail</mat-icon>
              <span>Mailbox</span>
            </button>

            <mat-divider></mat-divider>

            <!-- Sign out -->
            <button mat-menu-item type="button" (click)="logout()">
              <mat-icon>logout</mat-icon>
              <span>Sign out</span>
            </button>
          </mat-menu>

          <mat-menu #viewMenu="matMenu">
            @for (option of layoutOptions; track option.key) {
              <button
                mat-menu-item
                type="button"
                role="menuitemradio"
                [attr.aria-checked]="viewState.layout() === option.key"
                (click)="viewState.setLayout(option.key)"
              >
                <mat-icon>{{ option.icon }}</mat-icon>
                <span>{{ option.title }}</span>
                @if (viewState.layout() === option.key) {
                  <mat-icon class="!ml-2 !mr-0 !text-[#007979]" aria-hidden="true">check</mat-icon>
                }
              </button>
            }
          </mat-menu>
        </div>
      </header>

      <main
        class="mx-auto max-w-7xl px-4 py-2
               sm:px-6 lg:px-8"
      >
        <!-- Resource management -->
        <section class="mt-2">
          <!-- grid-cols-1 + min-w-0: on phones the column is the screen width, never the width of its widest content. -->
          <div class="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <!-- =======================================================
           Resource form
           ======================================================= -->
@if (viewState.showForm()) {
            <div [class]="viewState.layout() === 'split' ? 'min-w-0 lg:col-span-2' : 'min-w-0 lg:col-span-3'">
              @if (viewState.layout() !== 'split') {
                <app-admin-back-link label="Back to resources" (back)="cancelEdit()" />
              }
              <div
                class="overflow-hidden rounded-2xl border
                 border-gray-200 bg-white shadow-sm"
              >
                <!-- Form header -->
                <div
                  class="border-b border-gray-200 bg-gray-50
         px-6 py-2"
                >
                  <div class="flex items-start justify-between gap-4">
                    <div>
                      <p
                        class="text-xs font-semibold uppercase
               tracking-wider text-[#007979]"
                      >
                        {{ isBootcamp() ? 'Bootcamp details' : 'Resource details' }}
                      </p>

                      <h2 class="mt-1 text-xl font-semibold text-[#032D42]">
                        {{ (editingId() ? 'Edit ' : 'Create ') + noun() }}
                      </h2>

                      <p class="mt-1 text-sm text-gray-500">
                        {{
                          editingId()
                            ? 'Update the resource information below.'
                            : 'Add a resource that users can discover through Zebron.'
                        }}
                      </p>
                    </div>

                    <div class="flex shrink-0 flex-wrap items-center justify-end gap-3">
                    <!-- =====================================================
         EDIT MODE
         ===================================================== -->
                    @if (editingId()) {
                      <div
                        class="flex shrink-0
               flex-col
               items-stretch
               gap-1.5
               sm:flex-row
               sm:items-center"
                      >
                        <!-- Cancel -->
                        <button
                          type="button"
                          (click)="cancelEdit()"
                          [disabled]="saving()"
                          class="rounded-md
                 border border-gray-300
                 bg-white
                 px-2.5 py-1
                 text-[11px]
                 font-medium
                 text-gray-700
                 transition
                 hover:border-[#007979]/40
                 hover:bg-[#007979]/5
                 focus:outline-none
                 focus:ring-2
                 focus:ring-[#007979]/20
                 disabled:cursor-not-allowed
                 disabled:opacity-50"
                        >
                          Cancel
                        </button>

                        <!-- Update -->
                        <button
                          type="submit"
                          form="resourceForm"
                          [disabled]="saving()"
                          class="rounded-md
                 bg-[#007979]
                 px-2.5 py-1
                 text-[11px]
                 font-semibold
                 text-white
                 transition
                 hover:bg-[#032D42]/90
                 focus:outline-none
                 focus:ring-2
                 focus:ring-[#032D42]/30
                 disabled:cursor-not-allowed
                 disabled:opacity-50"
                        >
                          {{ saving() ? 'Saving...' : 'Update' }}
                        </button>

                        <!-- Editing indicator -->
                        <span
                          class="hidden
                 rounded-full
                 bg-[#007979]/10
                 px-2.5 py-1
                 text-[11px]
                 font-semibold
                 text-[#007979]
                 sm:inline-flex"
                        >
                          Editing
                        </span>
                      </div>
                    }

                    <!-- =====================================================
         CREATE MODE
         ===================================================== -->
                    @if (!editingId()) {
                      <button
                        type="button"
                        (click)="toggleNewResourceForm()"
                        [attr.aria-expanded]="showNewResourceForm()"
                        [attr.aria-label]="
                          showNewResourceForm() ? 'Hide resource form' : 'Show resource form'
                        "
                        class="inline-flex
               shrink-0
               items-center
               gap-1
               border-0
               bg-transparent
               p-0
               text-xs
               font-semibold
               text-[#007979]
               transition
               hover:text-[#032D42]
               focus:outline-none"
                      >
                        <span>
                          {{ showNewResourceForm() ? 'Hide' : 'Show' }}
                        </span>

                        <mat-icon
                          aria-hidden="true"
                          class="!m-0
                 !h-4
                 !w-4
                 !text-[18px]"
                        >
                          {{ showNewResourceForm() ? 'keyboard_arrow_up' : 'keyboard_arrow_down' }}
                        </mat-icon>
                      </button>
                    }
                    </div>
                  </div>
                </div>

                <form id="resourceForm" class="space-y-8 p-6" (ngSubmit)="saveResource()">
                  @if (editingId() || showNewResourceForm()) {
                    <!-- =================================================
                 Basic information
                 ================================================= -->
                    <section>
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">Basic information</h3>

                        <p class="mt-1 text-sm text-gray-500">
                          Core information users will see about this resource.
                        </p>
                      </div>

                      <div class="space-y-5">
                        <!-- Name / Slug -->
                        <div class="grid gap-5 sm:grid-cols-2">
                          <div>

                            <mat-form-field appearance="outline" class="zb-field">
                              <mat-label>Name</mat-label>
                              <input matInput
                              id="resourceName"
                              name="name"
                              type="text"
                              [(ngModel)]="form.name"
                              (ngModelChange)="generateSlug()"
                              required
                              placeholder="Food Assistance"
                            />
                            </mat-form-field>
                          </div>

                          <div>

                            <mat-form-field appearance="outline" class="zb-field">
                              <mat-label>Slug</mat-label>
                              <input matInput
                              id="resourceSlug"
                              name="slug"
                              type="text"
                              [(ngModel)]="form.slug"
                              required
                              placeholder="food-assistance"
                            />
                            </mat-form-field>

                            <p class="mt-1.5 text-xs text-gray-500">
                              Automatically generated from the resource name.
                            </p>
                          </div>
                        </div>

                        <!-- Category / Type -->
                        <div class="grid gap-5 sm:grid-cols-2">
                          <div>

                            <mat-form-field appearance="outline" class="zb-field">
                              <mat-label>Category</mat-label>
                              <mat-select
                              id="categoryId"
                              name="categoryId"
                              [(ngModel)]="form.categoryId"
                              (selectionChange)="syncHeader()"
                              required
                            >
                              <mat-option value="">Select a category</mat-option>

                              @for (category of categories(); track category.id) {
                                <mat-option [value]="category.id">
                                  {{ category.name }}
                                </mat-option>
                              }
                            </mat-select>
                            </mat-form-field>
                          </div>

                          <div>

                            <mat-form-field appearance="outline" class="zb-field">
                              <mat-label>Resource type</mat-label>
                              <mat-select
                              id="resourceType"
                              name="resourceType"
                              [(ngModel)]="form.resourceType"
                              required
                            >
                              @for (type of resourceTypes(); track type.id) {
                                <mat-option [value]="type.id">
                                  {{ type.name }}
                                </mat-option>
                              }
                            </mat-select>
                            </mat-form-field>
                          </div>
                        </div>

                        <!-- What the form adapts to -->
                        @if (form.categoryId || form.resourceType) {
                          <p class="-mt-2 flex flex-wrap items-center gap-1.5 rounded-lg bg-[#E8F4F4] px-3 py-2 text-xs text-[#035e5e]">
                            <mat-icon class="!h-4 !w-4 !text-base !leading-none" aria-hidden="true">tune</mat-icon>
                            Showing the fields for <strong>{{ profile().label }}</strong>.
                            Changing the category or type changes the fields below.
                          </p>
                        }

                        <!-- Location -->
                        @if (profile().showLocation) {
                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Location</mat-label>
                            <mat-select
                            id="locationId"
                            name="locationId"
                            [(ngModel)]="form.locationId"
                          >
                            <mat-option value="">Select a location</mat-option>

                            @for (location of locations(); track location.id) {
                              <mat-option [value]="location.id">
                                {{ location.city }}, {{ location.state }}
                                @if (location.zipCode) {
                                  {{ location.zipCode }}
                                }
                              </mat-option>
                            }
                          </mat-select>
                          </mat-form-field>

                          <p class="mt-1.5 text-xs text-gray-500">
                            {{ profile().locationHint }}
                          </p>
                        </div>
                        }

                        <!-- Description -->
                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Description</mat-label>
                            <textarea matInput
                            id="description"
                            name="description"
                            rows="4"
                            [(ngModel)]="form.description"
                            required
                            [placeholder]="profile().descriptionPlaceholder"
                          ></textarea>
                          </mat-form-field>
                          <div class="-mt-2 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              (click)="improveDescription()"
                              [disabled]="improving() || !form.description.trim()"
                              class="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#007979] hover:bg-[#007979]/10 disabled:opacity-50"
                            >
                              <mat-icon class="!h-4 !w-4 !text-base !leading-none {{ improving() ? 'animate-spin' : '' }}" aria-hidden="true">{{ improving() ? 'autorenew' : 'auto_awesome' }}</mat-icon>
                              {{ improving() ? 'Improving…' : 'Improve with AI' }}
                            </button>
                            @if (previousDescription() !== null) {
                              <button type="button" (click)="undoImprove()" class="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gray-600 hover:bg-gray-100">
                                <mat-icon class="!h-4 !w-4 !text-base !leading-none" aria-hidden="true">undo</mat-icon>
                                Undo
                              </button>
                              <span class="text-xs text-gray-500">Read it through: AI keeps the facts but can still make mistakes.</span>
                            }
                          </div>
                        </div>
                      </div>
                    </section>

                    <!-- =================================================
                 Contact & organization
                 ================================================= -->
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">
                          Contact & organization
                        </h3>

                        <p class="mt-1 text-sm text-gray-500">
                          Information users can use to reach or identify the organization behind
                          this resource.
                        </p>
                      </div>

                      <div class="grid gap-5 sm:grid-cols-2">
                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Website</mat-label>
                            <input matInput
                            id="website"
                            name="website"
                            type="url"
                            [(ngModel)]="form.website"
                            placeholder="https://example.org"
                          />
                          </mat-form-field>
                        </div>

                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>{{ profile().phoneLabel }}</mat-label>
                            <input matInput
                            id="phone"
                            name="phone"
                            type="tel"
                            [(ngModel)]="form.phone"
                            placeholder="555-555-5555"
                          />
                          </mat-form-field>
                        </div>

                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Email</mat-label>
                            <input matInput
                            id="email"
                            name="email"
                            type="email"
                            [(ngModel)]="form.email"
                            placeholder="contact@example.org"
                          />
                          </mat-form-field>
                        </div>

                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Organization ID</mat-label>
                            <input matInput
                            id="organizationId"
                            name="organizationId"
                            type="text"
                            [(ngModel)]="form.organizationId"
                            placeholder="Optional"
                          />
                          </mat-form-field>

                          <p class="mt-1.5 text-xs text-gray-500">
                            The Firestore ID of the associated organization.
                          </p>
                        </div>
                      </div>
                    </section>

                    <!-- =================================================
                 Availability
                 ================================================= -->
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">{{ profile().showEventDates ? 'When and how' : 'Availability' }}</h3>

                        <p class="mt-1 text-sm text-gray-500">
                          {{ profile().showEventDates ? 'When the event happens and whether people can join online.' : 'Tell users how and when this resource can be accessed.' }}
                        </p>
                      </div>

                      <div class="grid gap-3 sm:grid-cols-3">
                        <mat-checkbox class="zb-checkbox--top" name="online" [(ngModel)]="form.online"><span>
                            <span class="block text-sm font-semibold text-gray-900">
                              Available online
                            </span>

                            <span class="mt-1 block text-xs leading-5 text-gray-500">
                              Users can access this resource online.
                            </span>
                          </span></mat-checkbox>

                        @if (profile().showAlwaysAvailable) {
                        <mat-checkbox class="zb-checkbox--top" name="alwaysAvailable" [(ngModel)]="form.alwaysAvailable"><span>
                            <span class="block text-sm font-semibold text-gray-900">
                              Always available
                            </span>

                            <span class="mt-1 block text-xs leading-5 text-gray-500">
                              {{ profile().form === 'hotline' ? 'Answered 24 hours a day, 7 days a week.' : 'Open 24/7; no schedule.' }}
                            </span>
                          </span></mat-checkbox>
                        }

                        @if (profile().showAppointment) {
                        <mat-checkbox class="zb-checkbox--top" name="byAppointment" [(ngModel)]="form.byAppointment"><span>
                            <span class="block text-sm font-semibold text-gray-900">
                              By appointment
                            </span>

                            <span class="mt-1 block text-xs leading-5 text-gray-500">
                              Users must schedule an appointment.
                            </span>
                          </span></mat-checkbox>
                        }
                      </div>

                      <!-- Event date and time -->
                      @if (profile().showEventDates) {
                        <div class="mt-5 grid gap-5 sm:grid-cols-2">
                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Starts</mat-label>
                            <input matInput type="datetime-local" name="eventStart" [(ngModel)]="form.eventStart" required />
                          </mat-form-field>
                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Ends (optional)</mat-label>
                            <input matInput type="datetime-local" name="eventEnd" [(ngModel)]="form.eventEnd" [min]="form.eventStart" />
                          </mat-form-field>
                        </div>
                      }

                      <!-- Opening hours -->
                      @if (profile().showHours && !form.alwaysAvailable) {
                        <div class="mt-5 rounded-xl border border-gray-200">
                          <div class="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-2.5">
                            <h4 class="text-sm font-semibold text-gray-900">{{ profile().form === 'hotline' ? 'Hours answered' : 'Opening hours' }}</h4>
                            <span class="text-xs text-gray-500">Leave every day unticked if you don't know.</span>
                            <button
                              type="button"
                              (click)="copyMondayToWeekdays()"
                              class="ml-auto inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#007979] hover:bg-[#007979]/10"
                            >
                              <mat-icon class="!h-4 !w-4 !text-base !leading-none" aria-hidden="true">content_copy</mat-icon>
                              Copy Monday to weekdays
                            </button>
                          </div>
                          <div class="divide-y divide-gray-100">
                            @for (day of days; track day.key) {
                              <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
                                <mat-checkbox class="w-36" [name]="'open-' + day.key" [(ngModel)]="form.hours[day.key].open">
                                  <span class="text-sm font-medium text-gray-800">{{ day.label }}</span>
                                </mat-checkbox>
                                @if (form.hours[day.key].open) {
                                  <label class="flex items-center gap-2 text-sm text-gray-600">
                                    <span class="sr-only">{{ day.label }} opens</span>
                                    <input
                                      type="time"
                                      [name]="'opens-' + day.key"
                                      [(ngModel)]="form.hours[day.key].openTime"
                                      class="h-9 rounded-lg border border-gray-300 px-2 text-sm focus:border-[#007979] focus:outline-none focus:ring-2 focus:ring-[#007979]/20"
                                    />
                                  </label>
                                  <span class="text-sm text-gray-400" aria-hidden="true">to</span>
                                  <label class="flex items-center gap-2 text-sm text-gray-600">
                                    <span class="sr-only">{{ day.label }} closes</span>
                                    <input
                                      type="time"
                                      [name]="'closes-' + day.key"
                                      [(ngModel)]="form.hours[day.key].closeTime"
                                      class="h-9 rounded-lg border border-gray-300 px-2 text-sm focus:border-[#007979] focus:outline-none focus:ring-2 focus:ring-[#007979]/20"
                                    />
                                  </label>
                                } @else {
                                  <span class="text-sm text-gray-400">Closed</span>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      }
                    </section>

                    <!-- =================================================
                 Cost
                 ================================================= -->
                    @if (profile().showCost) {
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">Cost</h3>

                        <p class="mt-1 text-sm text-gray-500">
                          Describe whether users pay for this resource.
                        </p>
                      </div>

                      <div class="space-y-5">
                        <mat-checkbox class="zb-checkbox--top" name="free" [(ngModel)]="form.free"><span>
                            <span class="block text-sm font-semibold text-gray-900">
                              Free service
                            </span>

                            <span class="mt-1 block text-xs leading-5 text-gray-500">
                              This resource does not require payment.
                            </span>
                          </span></mat-checkbox>

                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>{{ profile().costLabel }}</mat-label>
                            <input matInput
                            id="costDescription"
                            name="costDescription"
                            type="text"
                            [(ngModel)]="form.costDescription"
                            [placeholder]="profile().costPlaceholder"
                          />
                          </mat-form-field>
                        </div>
                      </div>
                    </section>
                    }

                    <!-- =================================================
                 How to get help
                 ================================================= -->
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">How to get help</h3>
                        <p class="mt-1 text-sm text-gray-500">
                          What people need to know before they go or apply. All optional; anything filled in shows on the resource page.
                        </p>
                      </div>

                      <div class="grid gap-x-5 sm:grid-cols-2">
                        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
                          <mat-label>Who can use it</mat-label>
                          <textarea matInput id="eligibility" name="eligibility" rows="2" maxlength="1000"
                            [(ngModel)]="form.eligibility"
                            placeholder="Montgomery County residents with low income; no ID needed"></textarea>
                          <mat-hint>Eligibility: age, income, residence, status, referral needed…</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field">
                          <mat-label>What to bring</mat-label>
                          <textarea matInput id="documentsNeeded" name="documentsNeeded" rows="3" maxlength="1000"
                            [(ngModel)]="form.documentsNeeded"
                            placeholder="Photo ID&#10;Proof of address&#10;Recent pay stubs"></textarea>
                          <mat-hint>One item per line</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field">
                          <mat-label>How to apply</mat-label>
                          <textarea matInput id="howToApply" name="howToApply" rows="3" maxlength="1500"
                            [(ngModel)]="form.howToApply"
                            placeholder="Call to book an intake appointment, or walk in Tuesday mornings."></textarea>
                          <mat-hint>Steps, walk-in or appointment, wait times</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field">
                          <mat-label>Application link</mat-label>
                          <input matInput id="applyUrl" name="applyUrl" type="url" [(ngModel)]="form.applyUrl" placeholder="https://example.org/apply" />
                          <mat-hint>Shown as an "Apply" button</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field">
                          <mat-label>Languages</mat-label>
                          <input matInput id="languages" name="languages" type="text" [(ngModel)]="form.languages" placeholder="English, Spanish, French" />
                          <mat-hint>Separate with commas</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
                          <mat-label>Country</mat-label>
                          <mat-select id="resourceCountry" name="country" [(ngModel)]="form.country">
                            <mat-option value="US">United States</mat-option>
                            <mat-option value="CM">Cameroon</mat-option>
                            <mat-option value="WORLD">Worldwide (anyone, from any country)</mat-option>
                          </mat-select>
                          <mat-hint>Who it is for. Visitors see their own country's resources first; others are labelled with their country</mat-hint>
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
                          <mat-label>Area served</mat-label>
                          <input matInput id="serviceArea" name="serviceArea" type="text" maxlength="200" [(ngModel)]="form.serviceArea"
                            placeholder="Prince George's County · Maryland · Anywhere (online)" />
                          <mat-hint>Where people must live or be to use it</mat-hint>
                        </mat-form-field>
                      </div>
                    </section>

                    <!-- =================================================
                 Bootcamp programs (Bootcamps category only)
                 ================================================= -->
                    @if (profile().showPrograms) {
                      <section class="border-t border-gray-200 pt-7">
                        <app-bootcamp-programs-editor [resourceId]="editingId()" />
                      </section>
                    }

                    <!-- =================================================
                 Tags
                 ================================================= -->
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">Tags</h3>

                        <p class="mt-1 text-sm text-gray-500">
                          Add keywords that help users discover this resource.
                        </p>
                      </div>

                      <mat-form-field appearance="outline" class="zb-field">
                        <mat-label>Tags</mat-label>
                        <input matInput
                        id="tags"
                        name="tags"
                        type="text"
                        [(ngModel)]="form.tags"
                        [placeholder]="profile().tagsPlaceholder"
                      />
                      </mat-form-field>

                      <p class="mt-1.5 text-xs text-gray-500">Separate tags with commas.</p>
                    </section>

                    <!-- =================================================
                 Publishing
                 ================================================= -->
                    <section class="border-t border-gray-200 pt-7">
                      <div class="mb-4">
                        <h3 class="text-base font-semibold text-gray-900">Publishing</h3>

                        <p class="mt-1 text-sm text-gray-500">
                          Control the resource's publication and visibility.
                        </p>
                      </div>

                      <app-resource-reports-panel [resourceId]="editingId()" />

                      <div class="space-y-5">
                        <mat-form-field appearance="outline" class="zb-field">
                          <mat-label>Source</mat-label>
                          <input matInput id="sourceUrl" name="sourceUrl" type="url" [(ngModel)]="form.sourceUrl" placeholder="https://provider.org/services/food-pantry" />
                          <mat-hint>The official page where you confirmed these details. Shown with the verification date.</mat-hint>
                        </mat-form-field>

                        <div>

                          <mat-form-field appearance="outline" class="zb-field">
                            <mat-label>Status</mat-label>
                            <mat-select
                            id="status"
                            name="status"
                            [(ngModel)]="form.status"
                          >
                            @for (status of resourceStatuses; track status) {
                              <mat-option [value]="status">
                                {{ formatLabel(status) }}
                              </mat-option>
                            }
                          </mat-select>
                          </mat-form-field>
                        </div>

                        <div class="grid gap-3 sm:grid-cols-2">
                          <div>
                            <mat-checkbox class="zb-checkbox--top" name="verified" [(ngModel)]="form.verified" (ngModelChange)="form.checkedToday = $event"><span>
                                <span class="block text-sm font-semibold text-gray-900">
                                  Verified
                                </span>

                                <span class="mt-1 block text-xs leading-5 text-gray-500">
                                  Someone at Zebron confirmed the details with the provider.
                                  @if (lastVerifiedLabel()) {
                                    Last checked {{ lastVerifiedLabel() }}.
                                  }
                                </span>
                              </span></mat-checkbox>
                            @if (form.verified) {
                              <mat-checkbox class="ml-8 mt-1 block" name="checkedToday" [(ngModel)]="form.checkedToday">
                                <span class="text-xs font-medium text-gray-700">I checked the details today</span>
                              </mat-checkbox>
                            }
                            <p class="ml-8 mt-1 text-xs {{ formReview().due ? 'font-medium text-amber-700' : 'text-gray-500' }}">{{ formReviewText() }}</p>
                          </div>

                          <mat-checkbox class="zb-checkbox--top" name="featured" [(ngModel)]="form.featured"><span>
                              <span class="block text-sm font-semibold text-gray-900">
                                Featured
                              </span>

                              <span class="mt-1 block text-xs leading-5 text-gray-500">
                                Highlight this resource in featured results.
                              </span>
                            </span></mat-checkbox>
                        </div>
                      </div>
                    </section>

                    <!-- Error -->
                    @if (error()) {
                      <div
                        class="rounded-xl border border-red-200
                       bg-red-50 p-4 text-sm text-red-700"
                      >
                        {{ error() }}
                      </div>
                    }

                    <!-- Actions -->
                    <div
                      class="flex flex-row
         items-center
         justify-end
         gap-2
         border-t border-gray-200
         pt-6"
                    >
                      @if (editingId()) {
                        <button
                          type="button"
                          (click)="cancelEdit()"
                          class="rounded-lg border border-gray-300
                         bg-white px-5 py-2.5 text-sm font-medium
                         text-gray-700 transition hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                      }

                      <button
                        type="submit"
                        [disabled]="saving()"
                        class="rounded-lg bg-[#032D42] px-5 py-2.5
                       text-sm font-semibold text-white shadow-sm
                       transition hover:bg-[#032D42]/90
                       disabled:cursor-not-allowed
                       disabled:opacity-50"
                      >
                        {{
                          saving()
                            ? 'Saving...'
                            : editingId()
                              ? 'Update ' + noun()
                              : 'Create ' + noun()
                        }}
                      </button>
                    </div>
                  }
                </form>
              </div>
            </div>

}
            <!-- =======================================================
           Existing resources
           ======================================================= -->
@if (viewState.showList()) {
            <aside [class]="viewState.layout() === 'split' ? 'min-w-0 lg:col-span-1 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto' : 'min-w-0 lg:col-span-3'">
              <div
                class="overflow-hidden rounded-2xl border
                 border-gray-200 bg-white shadow-sm"
              >
                <!-- Find resources with AI -->
                @if (aiFinderOpen()) {
                  <app-ai-resource-finder
                    [categories]="categories()"
                    [resourceTypes]="resourceTypes()"
                    [locations]="locations()"
                    [existing]="resources()"
                    (added)="loadData()"
                    (closed)="aiFinderOpen.set(false)"
                  />
                }

                <!-- Directory header -->
                <div
                  class="border-b border-gray-200 bg-[#66BB6A]/80
                   px-5 py-2"
                >
                  <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div class="min-w-0 flex-1">
                      <p
                        class="text-xs font-semibold uppercase
                         tracking-wider text-[#007979]"
                      >
                        Directory
                      </p>

                      <h2 class="mt-1 truncate text-lg font-semibold text-[#032D42]">Existing resources</h2>

                      @if (viewState.layout() !== 'split') {
                        <p class="mt-1 text-sm text-white">Select a resource to edit or delete it.</p>
                      }
                    </div>

                    <div class="flex shrink-0 items-center gap-2">
                      <!-- View (List, Cards, Split) is in the ⋮ menu at the top of the page. -->
                      @if (loading()) {
                        <span class="text-xs text-gray-600"> Loading... </span>
                      } @else if (viewState.layout() !== 'split') {
                        <!-- The count is hidden in split view, where space is tight (the search bar shows it). -->
                        <span
                          class="rounded-full bg-white/80 px-2.5 py-1
                           text-xs font-semibold text-gray-600"
                        >
                          {{ resources().length }}
                        </span>
                      }

                      <button
                        type="button"
                        (click)="aiFinderOpen.set(!aiFinderOpen())"
                        [attr.aria-expanded]="aiFinderOpen()"
                        class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#032D42]/20 bg-white px-3 py-2 text-sm font-medium text-[#032D42] shadow-sm transition hover:bg-gray-50"
                      >
                        <mat-icon class="!h-[18px] !w-[18px] !text-[18px] !leading-none text-[#007979]" aria-hidden="true">travel_explore</mat-icon>
                        <span class="hidden sm:inline">Find with AI</span>
                      </button>

                      @if (viewState.layout() !== 'split') {
                        <button
                          type="button"
                          (click)="startCreate()"
                          class="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#032D42] px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#032D42]/90"
                          aria-label="Create Resource"
                          title="Create Resource"
                        >
                          <mat-icon class="!h-5 !w-5 !text-[18px]" aria-hidden="true">add</mat-icon>
                          <span class="hidden sm:inline">Create Resource</span>
                        </button>
                      }
                    </div>
                  </div>
                </div>


                <!-- Empty state -->
                @if (!loading() && resources().length === 0) {
                  <div class="p-6 text-center">
                    <div
                      class="mx-auto flex h-10 w-10 items-center
                       justify-center rounded-full bg-gray-100
                       text-gray-400"
                    >
                      —
                    </div>

                    <p class="mt-3 text-sm font-medium text-gray-700">No resources found</p>

                    <p class="mt-1 text-xs text-gray-500">Use Create Resource to add the first one.</p>
                  </div>
                }

                <!-- Needs attention: due for review / reported -->
                @if (resources().length > 0) {
                  <div class="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-2.5" role="group" aria-label="Show">
                    @for (option of [
                      { key: 'all', label: 'All', count: resources().length },
                      { key: 'due', label: 'Due for review', count: dueCount() },
                      { key: 'reported', label: 'Reported problems', count: reportedCount() }
                    ]; track option.key) {
                      <button type="button" (click)="attentionFilter.set($any(option.key))" [attr.aria-pressed]="attentionFilter() === option.key"
                        [class]="attentionFilter() === option.key
                          ? 'inline-flex items-center gap-1.5 rounded-full bg-[#032D42] px-3 py-1 text-xs font-semibold text-white'
                          : 'inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:border-[#007979]'">
                        {{ option.label }}
                        <span [class]="option.key === 'reported' && option.count ? 'rounded-full bg-red-100 px-1.5 text-red-700' : option.key === 'due' && option.count ? 'rounded-full bg-amber-100 px-1.5 text-amber-800' : 'opacity-70'">{{ option.count }}</span>
                      </button>
                    }

                    <!-- Status filter -->
                    <!-- Status filter (zb-select): about a third of the row on phones -->
                    <zb-select
                      class="ml-auto max-w-[13rem] max-sm:w-1/2 sm:w-auto"
                      label="Status"
                      ariaLabel="Filter resources by status"
                      [options]="statusOptions()"
                      [(value)]="statusFilter"
                      [clearValue]="'all'"
                    />
                  </div>
                }

                <!-- Show matching / Filter out chips -->
                @if (resources().length > 0) {
                  <div class="px-4 pt-2.5">
                    <zb-filter-chips [shown]="filteredResources().length" [total]="resources().length" />
                  </div>
                }

                <!-- Resource list -->
                @if (resources().length > 0 && filteredResources().length === 0) {
                  <p class="p-6 text-center text-sm text-gray-500">
                    {{ statusFilter() !== 'all' && !searchTerm().trim() && attentionFilter() === 'all'
                      ? 'No ' + formatLabel(statusFilter()).toLowerCase() + ' resources.'
                      : attentionFilter() === 'due' ? 'Nothing is due for review' + (statusFilter() !== 'all' ? ' with this status.' : '.')
                      : attentionFilter() === 'reported' ? 'No open problem reports' + (statusFilter() !== 'all' ? ' with this status.' : '.')
                      : 'No resources match your search' + (statusFilter() !== 'all' ? ' and status.' : '.') }}
                  </p>
                }

                @if (filteredResources().length > 0) {
                  <div [class]="viewState.layout() === 'cards' ? 'grid min-w-0 grid-cols-1 gap-3 p-2 sm:grid-cols-2 sm:p-3 lg:grid-cols-3' : 'min-w-0 divide-y divide-gray-200'">
                    @for (resource of filteredResources(); track resource.id) {
                      <div
                        [class]="viewState.layout() === 'cards'
                          ? 'min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-3 shadow-sm transition hover:shadow sm:p-4'
                          : 'min-w-0 p-3 transition hover:bg-gray-50 sm:p-4'"
                        [class.bg-[#007979]/5]="editingId() === resource.id"
                      >
                        <!-- =====================================================
         Resource name + Show / Hide toggle
         ===================================================== -->
                        <div
                          class="flex items-center
             justify-between
             gap-3"
                        >
                          <div class="min-w-0">
                            <h3
                              class="text-sm font-semibold text-gray-900"
                              [class.truncate]="!isExistingResourceExpanded(resource.id)"
                              [class.break-words]="isExistingResourceExpanded(resource.id)"
                            >
                              {{ resource.name }}
                            </h3>
                          </div>

                          <!-- Show / Hide: List and Split views only (cards show everything; long text has More) -->
                          @if (viewState.layout() !== 'cards') {
                          <!-- Individual resource toggle -->
                          <button
                            type="button"
                            (click)="toggleExistingResource(resource.id)"
                            [attr.aria-expanded]="isExistingResourceExpanded(resource.id)"
                            class="inline-flex
               shrink-0
               items-center
               gap-1
               border-0
               bg-transparent
               p-0
               text-xs
               font-semibold
               text-[#007979]
               transition
               hover:text-[#032D42]
               focus:outline-none"
                          >
                            <span>
                              {{ isExistingResourceExpanded(resource.id) ? 'Hide' : 'Show' }}
                            </span>

                            <span aria-hidden="true" class="text-base leading-none">
                              {{ isExistingResourceExpanded(resource.id) ? '▲' : '▼' }}
                            </span>
                          </button>
                          }
                        </div>

                        <!-- =====================================================
         Existing resource details
         ===================================================== -->
                        @if (isExistingResourceExpanded(resource.id) || viewState.layout() === 'cards') {
                          <!-- Slug + status -->
                          <div
                            class="mt-1 flex items-start
               justify-between
               gap-3"
                          >
                            <p
                              class="min-w-0 font-mono text-xs text-gray-500"
                              [class.truncate]="!isExistingResourceExpanded(resource.id)"
                              [class.break-all]="isExistingResourceExpanded(resource.id)"
                            >
                              {{ resource.slug }}
                            </p>

                            <span
                              class="shrink-0
                 rounded-full
                 bg-gray-100
                 px-2
                 py-1
                 text-xs
                 font-medium
                 text-gray-700"
                              [zbFilterValue]="{ field: 'status', fieldLabel: 'Status', value: resource.status, valueLabel: formatLabel(resource.status) }"
                            >
                              {{ formatLabel(resource.status) }}
                            </span>
                          </div>

                          <!-- Category, type and place: each has a filter button -->
                          <p class="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-gray-500">
                            @if (fieldOf(resource, 'category'); as category) {
                              <span [zbFilterValue]="{ field: 'category', fieldLabel: 'Category', value: category }">{{ category }}</span>
                            }
                            @if (fieldOf(resource, 'type'); as type) {
                              <span aria-hidden="true">·</span>
                              <span [zbFilterValue]="{ field: 'type', fieldLabel: 'Type', value: type }">{{ type }}</span>
                            }
                            @if (fieldOf(resource, 'city'); as city) {
                              <span aria-hidden="true">·</span>
                              <span [zbFilterValue]="{ field: 'city', fieldLabel: 'City', value: city }">{{ city }}</span>
                            }
                            @if (fieldOf(resource, 'state'); as state) {
                              <span [zbFilterValue]="{ field: 'state', fieldLabel: 'State', value: state }">{{ state }}</span>
                            }
                            @if (resource.online) {
                              <span aria-hidden="true">·</span>
                              <span [zbFilterValue]="{ field: 'online', fieldLabel: 'Online', value: 'yes', valueLabel: 'Online' }">Online</span>
                            }
                          </p>

                          <!-- Description -->
                          @if (resource.description) {
                            <p
                              [id]="'resource-desc-' + resource.id"
                              class="mt-3 whitespace-pre-line text-sm leading-5 text-gray-600"
                              [class.line-clamp-3]="!isExistingResourceExpanded(resource.id)"
                            >
                              {{ resource.description }}
                            </p>
                            @if (viewState.layout() === 'cards' && (isExistingResourceExpanded(resource.id) || isLongText(resource))) {
                              <button
                                type="button"
                                class="mt-1 text-xs font-semibold text-[#007979] hover:text-[#032D42] hover:underline"
                                [attr.aria-expanded]="isExistingResourceExpanded(resource.id)"
                                [attr.aria-controls]="'resource-desc-' + resource.id"
                                (click)="toggleExistingResource(resource.id)"
                              >
                                {{ isExistingResourceExpanded(resource.id) ? 'Less' : 'More' }}
                              </button>
                            }
                          }

                          <!-- Verification status and actions -->
                          <div
                            class="mt-3 flex flex-wrap items-center justify-between gap-2"
                          >
                            <!-- Verification status -->
                            <div class="flex min-w-0 flex-wrap items-center gap-1">
                              @if (resource.verified) {
                                <span
                                  class="inline-flex
                     rounded-full
                     bg-[#007979]/10
                     px-2.5
                     py-1
                     text-xs
                     font-medium
                     text-[#007979]"
                                  [zbFilterValue]="{ field: 'verified', fieldLabel: 'Verification', value: 'yes', valueLabel: 'Verified' }"
                                >
                                  Verified
                                </span>
                              } @else {
                                <span
                                  class="inline-flex
                     rounded-full
                     bg-gray-100
                     px-2.5
                     py-1
                     text-xs
                     font-medium
                     text-gray-500"
                                  [zbFilterValue]="{ field: 'verified', fieldLabel: 'Verification', value: 'no', valueLabel: 'Not verified' }"
                                >
                                  Not verified
                                </span>
                              }
                              @let review = reviewOf(resource);
                              @if (resource.status === 'published' && review.due) {
                                <span class="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800"
                                  [title]="review.never ? 'Never verified' : 'Next check was due ' + review.overdueDays + ' days ago'">
                                  Due for review
                                </span>
                              }
                              @if (reportCounts().get(resource.id); as reportCount) {
                                <span class="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                                  {{ reportCount }} {{ reportCount === 1 ? 'report' : 'reports' }}
                                </span>
                              }
                            </div>

                            <!-- Actions -->
                            <div class="ml-auto flex shrink-0 gap-1.5">
                              <button
                                type="button"
                                (click)="editResource(resource)"
                                class="rounded-md
                   border
                   border-gray-300
                   bg-white
                   px-2.5
                   py-1.5
                   text-xs
                   font-medium
                   text-gray-700
                   transition
                   hover:border-[#007979]/40
                   hover:bg-[#007979]/5"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                (click)="deleteResource(resource)"
                                class="rounded-md
                   border
                   border-red-200
                   px-2.5
                   py-1.5
                   text-xs
                   font-medium
                   text-red-600
                   transition
                   hover:bg-red-50"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            </aside>
            }
          </div>
        </section>
      </main>
    </div>
  `,
})
export class ResourceAdminComponent implements OnInit {
  private readonly resourceStore = inject(ResourceStore);
  private readonly categoryStore = inject(CategoryStore);
  private readonly locationStore = inject(LocationStore);
  private readonly resourceTypeStore = inject(ResourceTypeStore);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(HotToastService);
  private readonly pageTitle = inject(PageTitleService);

  /** Programs editor, present while editing a bootcamp. */
  private readonly programsEditor = viewChild(BootcampProgramsEditorComponent);

  /** True when the form's category is a bootcamp category. */
  protected isBootcamp(): boolean {
    const category = this.categories().find((item) => item.id === this.form.categoryId);
    return resourceKind(category).kind === 'bootcamp';
  }

  /** "bootcamp" or "resource", for titles and buttons. */
  protected noun(): string {
    return this.isBootcamp() ? 'bootcamp' : 'resource';
  }

  /** The universal header says "Bootcamps" while a bootcamp is open. */
  protected syncHeader(): void {
    this.pageTitle.setTitle(this.viewState.showForm() && this.isBootcamp() ? 'Bootcamps' : 'Resources');
  }

  protected readonly resources = this.resourceStore.resources;
  protected readonly categories = this.categoryStore.categories;
  protected readonly locations = this.locationStore.locations;
 protected readonly resourceTypes =
  this.resourceTypeStore.activeResourceTypes;

  /**
   * Search text used to filter existing resources.
   */

  // =========================================================
  // Views (list / form) and display preference
  // =========================================================

  protected readonly viewState = adminViewState('resources');

  /** Phones only: the search bar is hidden until the search icon is tapped. */
  protected readonly mobileSearchOpen = signal(false);

  /** List / Cards / Split, chosen from the ⋮ menu. */
  protected readonly layoutOptions = ADMIN_LAYOUT_OPTIONS;

  protected readonly currentLayout = computed(
    () => ADMIN_LAYOUT_OPTIONS.find((option) => option.key === this.viewState.layout()) ?? ADMIN_LAYOUT_OPTIONS[0],
  );

  /** "Create": an empty form. */
  protected startCreate(): void {
    this.resetForm();
    this.showNewResourceForm.set(true);
    this.viewState.openForm();
    this.syncHeader();
  }

  /** Search text (shared with the toolbar). */
  protected readonly searchTerm = this.viewState.search;

  /**
   * Existing resources filtered by status, the attention filter and the search field.
   *
   * Searches across the resource name, slug,
   * description, and website.
   */
  protected readonly filteredResources = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const attention = this.attentionFilter();
    const status = this.statusFilter();
    const reports = this.reportCounts();
    const byStatus = status === 'all'
      ? this.resources()
      : this.resources().filter((resource) => resource.status === status);
    const pool = attention === 'all'
      ? byStatus
      : byStatus.filter((resource) =>
          attention === 'reported'
            ? reports.has(resource.id)
            : resource.status === 'published' && this.reviewOf(resource).due,
        );

    const searched = !search
      ? pool
      : pool.filter(
          (resource) =>
            resource.name?.toLowerCase().includes(search) ||
            resource.slug?.toLowerCase().includes(search) ||
            resource.description?.toLowerCase().includes(search) ||
            resource.website?.toLowerCase().includes(search),
        );

    // Show matching / Filter out (the values' filter buttons).
    return this.listFilter.apply(searched, (resource, field) => this.fieldOf(resource, field));
  });

  // ---------- Show matching / Filter out (shared/list-filter) ----------
  protected readonly listFilter = inject(ListFilter);

  /** The value of a filterable field, as shown in the list (names, not ids). */
  protected fieldOf(resource: Resource, field: string): string {
    switch (field) {
      case 'status':
        return resource.status;
      case 'category':
        return this.categories().find((item) => item.id === resource.categoryId)?.name ?? '';
      case 'type':
        return this.resourceTypes().find((item) => item.id === resource.resourceType || item.slug === resource.resourceType)?.name ?? '';
      case 'city':
        return this.locations().find((item) => item.id === resource.locationId)?.city ?? '';
      case 'state':
        return this.locations().find((item) => item.id === resource.locationId)?.state ?? '';
      case 'online':
        return resource.online ? 'yes' : 'no';
      case 'verified':
        return resource.verified ? 'yes' : 'no';
      default:
        return '';
    }
  }

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);

  // =========================================================
  // New Resource Form Visibility
  // =========================================================

  /**
   * Controls whether the new-resource form fields
   * are visible.
   *
   * The form starts open so users can immediately
   * begin entering a new resource.
   */
  protected readonly showNewResourceForm = signal(true);

  /**
   * Toggle the new-resource form visibility.
   */
  protected toggleNewResourceForm(): void {
    this.showNewResourceForm.update((visible) => !visible);
  }

  // =========================================================
  // Existing Resource Expand / Collapse State
  // =========================================================

  /**
   * Tracks which existing resource records are expanded.
   *
   * Each resource is tracked independently by its Firestore ID.
   */
  protected readonly expandedResources = signal<Set<string>>(new Set());

  /**
   * Toggle the details for one existing resource.
   */
  protected toggleExistingResource(resourceId: string): void {
    this.expandedResources.update((expanded) => {
      const next = new Set(expanded);

      if (next.has(resourceId)) {
        next.delete(resourceId);
      } else {
        next.add(resourceId);
      }

      return next;
    });
  }

  /**
   * Determine whether an existing resource
   * is currently expanded.
   */
  protected isExistingResourceExpanded(resourceId: string): boolean {
    return this.expandedResources().has(resourceId);
  }

  /**
   * Cards: whether anything is likely cut off (a description longer than
   * about three lines, or a long name or slug), so the card shows More.
   */
  protected isLongText(resource: Resource): boolean {
    return (resource.description?.length ?? 0) > 120 || resource.name.length > 34 || resource.slug.length > 40;
  }

  protected readonly resourceStatuses: ResourceStatus[] = [
    'draft',
    'pending',
    'published',
    'archived',
  ];

  private readonly countryService = inject(CountryService);
  protected form = this.createEmptyForm();

  protected readonly days = DAYS;

  /** Admin → Resources → Find with AI panel. */
  protected readonly aiFinderOpen = signal(false);

  /** When the resource being edited was last verified. */
  private readonly lastVerifiedAt = signal<Date | null>(null);
  protected readonly lastVerifiedLabel = computed(() => {
    const date = this.lastVerifiedAt();
    return date ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  });

  // =========================================================
  // Review schedule and problem reports
  // =========================================================

  private readonly reportService = inject(ResourceReportService);
  private readonly destroyRef = inject(DestroyRef);

  /** Open problem reports per resource ID. */
  protected readonly reportCounts = this.reportService.openCountsByResource;

  /** List filter: everything, due for review, or with open reports. */
  protected readonly attentionFilter = signal<'all' | 'due' | 'reported'>('all');

  /** List filter: one status (draft, pending, published, archived) or all. Combines with the filter above and search. */
  protected readonly statusFilter = signal<ResourceStatus | 'all'>('all');

  /** Status filter choices with counts and colours (zb-select). */
  protected readonly statusOptions = computed<ZbSelectOption<ResourceStatus | 'all'>[]>(() => [
    { value: 'all', label: 'All statuses', count: this.resources().length },
    ...this.resourceStatuses.map((status) => ({
      value: status as ResourceStatus | 'all',
      label: this.formatLabel(status),
      count: this.statusCounts()[status] ?? 0,
      dot: STATUS_DOTS[status] ?? '#94a3b8',
    })),
  ]);

  /** How many resources have each status, for the status filter's options. */
  protected readonly statusCounts = computed(() => {
    const counts = Object.fromEntries(this.resourceStatuses.map((status) => [status, 0])) as Record<ResourceStatus, number>;
    for (const resource of this.resources()) {
      if (resource.status in counts) counts[resource.status]++;
    }
    return counts;
  });

  protected readonly dueCount = computed(
    () => this.resources().filter((resource) => resource.status === 'published' && this.reviewOf(resource).due).length,
  );

  protected readonly reportedCount = computed(() => this.reportCounts().size);

  protected reviewOf(resource: Resource): ReviewState {
    return reviewState(resource, this.categories().find((category) => category.id === resource.categoryId));
  }

  /** Review state of the resource in the form (verifying today counts). */
  protected formReview(): ReviewState {
    const category = this.categories().find((item) => item.id === this.form.categoryId);
    const last = this.form.verified && this.form.checkedToday ? new Date() : this.lastVerifiedAt();
    return reviewState({ verified: this.form.verified, lastVerifiedAt: last ? { toDate: () => last } : null }, category);
  }

  protected formReviewText(): string {
    const review = this.formReview();
    const every = `This category is checked every ${review.intervalDays} days.`;
    if (review.never) {
      return `${every} Not verified yet.`;
    }
    const next = review.nextReview!.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return review.due ? `${every} The next check was due ${next}.` : `${every} Next check by ${next}.`;
  }

  // Improve with AI (shared AI engine)
  private readonly ai = inject(AiService);
  protected readonly improving = signal(false);
  protected readonly previousDescription = signal<string | null>(null);

  protected async improveDescription(): Promise<void> {
    const text = this.form.description.trim();
    if (!text) return;
    this.improving.set(true);
    try {
      const result = await this.ai.improve('resources', text, `the description of ${this.profile().label.toLowerCase()} "${this.form.name}" in a public directory`);
      this.previousDescription.set(this.form.description);
      this.form.description = result.text;
    } catch (error) {
      this.toast.error(AiService.message(error));
    } finally {
      this.improving.set(false);
    }
  }

  protected undoImprove(): void {
    const previous = this.previousDescription();
    if (previous !== null) {
      this.form.description = previous;
      this.previousDescription.set(null);
    }
  }

  /** Which fields to show for the chosen category and resource type. */
  protected profile(): ResourceFormProfile {
    const category = this.categories().find((item) => item.id === this.form.categoryId);
    const type = this.resourceTypes().find((item) => item.id === this.form.resourceType || item.slug === this.form.resourceType);
    return resourceFormProfile(category, type);
  }

  protected copyMondayToWeekdays(): void {
    const monday = this.form.hours.monday;
    for (const key of ['tuesday', 'wednesday', 'thursday', 'friday'] as const) {
      this.form.hours[key] = { ...monday };
    }
  }

  ngOnInit(): void {
    this.loadData();
    // Keep open problem reports live while this page is open.
    this.reportService.watch(this.destroyRef);
  }

  /**
   * Load resources, categories, and locations for the admin page.
   */
  protected async loadData(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      await Promise.all([
        this.resourceStore.loadAllResources(),
        this.categoryStore.loadCategories(),
        this.locationStore.loadLocations(),
        this.resourceTypeStore.loadResourceTypes(),
      ]);
    } catch (error) {
      console.error('Failed to load resource admin data:', error);

      this.error.set('Unable to load resources. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Automatically create a URL-friendly slug from the resource name.
   */
  protected generateSlug(): void {
    if (this.editingId()) {
      return;
    }

    this.form.slug = this.form.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Save a new or existing resource.
   */
  /**
   * Create a new resource or update an existing resource.
   */
  protected async saveResource(): Promise<void> {
    // =========================================================
    // Prevent duplicate submissions
    // =========================================================

    if (this.saving()) {
      return;
    }

    // =========================================================
    // Basic required-field validation
    //
    // These checks are intentionally performed in TypeScript
    // so resources cannot be saved with empty required values
    // even if browser form validation is bypassed.
    // =========================================================

    const name = this.form.name?.trim() || '';

    const slug = this.form.slug?.trim().toLowerCase() || '';

    const description = this.form.description?.trim() || '';

    const categoryId = this.form.categoryId?.trim() || '';

    const resourceType = this.form.resourceType?.trim() || '';

    if (!name) {
      this.toast.error('Resource name is required.');

      return;
    }

    if (!slug) {
      this.toast.error('Resource slug is required.');

      return;
    }

    if (!description) {
      this.toast.error('Resource description is required.');

      return;
    }

    if (!categoryId) {
      this.toast.error('Please select a category.');

      return;
    }

    if (!resourceType) {
      this.toast.error('Please select a resource type.');

      return;
    }

    // =========================================================
    // Authentication
    // =========================================================

    const currentUser = this.authService.user();

    if (!currentUser) {
      this.toast.error('You must be signed in to save a resource.');

      return;
    }

    // =========================================================
    // Normalize optional values
    // =========================================================

    const website = this.form.website?.trim() || '';

    const phone = this.form.phone?.trim() || '';

    const email = this.form.email?.trim() || '';

    const organizationId = this.form.organizationId?.trim() || '';

    const locationId = this.form.locationId?.trim() || '';

    const applyUrl = this.form.applyUrl?.trim() || '';
    const sourceUrl = this.form.sourceUrl?.trim() || '';
    for (const [label, url] of [['Website', website], ['Application link', applyUrl], ['Source', sourceUrl]] as const) {
      if (url && !/^https?:\/\/\S+\.\S+/i.test(url)) {
        this.toast.error(`${label} must be a full web address starting with https://`);
        return;
      }
    }

    const languages = [...new Set(
      (this.form.languages ?? '')
        .split(',')
        .map((language) => language.trim())
        .filter(Boolean)
        .map((language) => language.charAt(0).toUpperCase() + language.slice(1)),
    )].slice(0, 20);

    const tags =
      this.form.tags
        ?.split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean) || [];

    // =========================================================
    // Build cost information
    // =========================================================

    const costDescription = this.form.costDescription?.trim() || '';

    const cost = {
      free: this.form.free,

      ...(costDescription
        ? {
            description: costDescription,
          }
        : {}),
    };

    // =========================================================
    // Build availability information
    // =========================================================

    const profile = this.profile();

    if (profile.showEventDates && !this.form.eventStart) {
      this.toast.error('Add the date and time the event starts.');
      return;
    }

    // Hours only when this kind of resource has them and some day is set.
    const hoursSet = DAYS.some((day) => this.form.hours[day.key].open);
    const days: Partial<Record<DayKey, AvailabilityDay>> = {};
    if (profile.showHours && !this.form.alwaysAvailable && hoursSet) {
      for (const day of DAYS) {
        const value = this.form.hours[day.key];
        days[day.key] = value.open
          ? { open: true, ...(value.openTime ? { openTime: value.openTime } : {}), ...(value.closeTime ? { closeTime: value.closeTime } : {}) }
          : { open: false };
      }
    }

    const availability = {
      alwaysAvailable: profile.showAlwaysAvailable && this.form.alwaysAvailable,

      byAppointment: profile.showAppointment && this.form.byAppointment,

      ...days,
    };

    // =========================================================
    // Build resource
    // =========================================================

    // Form-only fields are not stored as they are.
    const { hours, eventStart, eventEnd, checkedToday, languages: languagesText, ...formFields } = this.form;
    void hours;
    void languagesText;

    const resource = {
      ...formFields,

      // The verification date: set when someone confirms the details today.
      ...(this.form.verified && checkedToday ? { lastVerifiedAt: serverTimestamp() as unknown as Resource['lastVerifiedAt'] } : {}),

      eventStart: profile.showEventDates ? eventStart : '',

      eventEnd: profile.showEventDates ? eventEnd : '',

      name,

      slug,

      description,

      categoryId,

      locationId: profile.showLocation ? locationId : '',

      organizationId,

      resourceType,

      website,

      phone,

      email,

      tags,

      cost,

      availability,

      eligibility: this.form.eligibility.trim(),
      documentsNeeded: this.form.documentsNeeded.trim(),
      howToApply: this.form.howToApply.trim(),
      applyUrl,
      languages,
      serviceArea: this.form.serviceArea.trim(),
      sourceUrl,
      country: this.form.country,

      online: this.form.online,

      status: this.form.status,

      verified: this.form.verified,

      featured: this.form.featured,

      createdBy: currentUser.id,
    };

    // =========================================================
    // Save
    // =========================================================

    const programsEditor = this.isBootcamp() ? this.programsEditor() : undefined;
    const programsProblem = programsEditor?.validate() ?? '';
    if (programsProblem) {
      this.toast.error(programsProblem);
      return;
    }

    this.saving.set(true);

    this.error.set(null);

    const editingId = this.editingId();
    const noun = this.isBootcamp() ? 'Bootcamp' : 'Resource';

    try {
      let savedId = editingId;
      if (editingId) {
        await this.resourceStore.updateResource(editingId, resource);
      } else {
        savedId = await this.resourceStore.createResource(resource);
      }

      // Bootcamp programs live in bootcamps/{resourceId}.
      if (programsEditor && savedId) {
        await programsEditor.save(savedId, currentUser.id);
      }

      this.toast.success(editingId ? `${noun} updated successfully.` : `${noun} created successfully.`);

      // =======================================================
      // Reset and refresh
      // =======================================================

      this.resetForm();
      this.viewState.backToList();
      this.syncHeader();

      await this.loadData();
    } catch (error) {
      console.error('Failed to save resource:', error);

      this.toast.error(
        `Unable to save resource: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Load a resource into the form for editing.
   */
  protected editResource(resource: Resource): void {
    this.editingId.set(resource.id);
    this.viewState.openForm();

    this.form = {
      name: resource.name,
      slug: resource.slug,
      description: resource.description,

      categoryId: resource.categoryId,

      locationId: resource.locationId ?? '',

      organizationId: resource.organizationId ?? '',

      resourceType: resource.resourceType,

      website: resource.website ?? '',
      phone: resource.phone ?? '',
      email: resource.email ?? '',

      online: resource.online,

      alwaysAvailable: resource.availability?.alwaysAvailable ?? false,

      byAppointment: resource.availability?.byAppointment ?? false,

      free: resource.cost?.free ?? true,

      costDescription: resource.cost?.description ?? '',

      tags: resource.tags.join(', '),

      status: resource.status,

      verified: resource.verified,

      featured: resource.featured,

      hours: hoursFrom(resource.availability),

      eventStart: resource.eventStart ?? '',

      eventEnd: resource.eventEnd ?? '',

      eligibility: resource.eligibility ?? '',
      documentsNeeded: resource.documentsNeeded ?? '',
      howToApply: resource.howToApply ?? '',
      applyUrl: resource.applyUrl ?? '',
      languages: (resource.languages ?? []).join(', '),
      serviceArea: resource.serviceArea ?? '',
      sourceUrl: resource.sourceUrl ?? '',
      country: resourceCountry(resource, this.locations().find((item) => item.id === resource.locationId)) as 'US' | 'CM' | 'WORLD',

      checkedToday: false,
    };
    this.lastVerifiedAt.set(resource.lastVerifiedAt?.toDate() ?? null);
    this.syncHeader();

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  /**
   * Cancel editing and return to a blank form.
   */
  protected cancelEdit(): void {
    this.resetForm();
    this.viewState.backToList();
    this.syncHeader();
  }

  /**
   * Search existing resources.
   */
  protected onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.searchTerm.set(input.value);
  }

  /**
   * Clear the resource search.
   */
  protected clearSearch(): void {
    this.searchTerm.set('');
  }

  /**
   * Sign the current administrator out of Firebase.
   *
   * Uses the existing AuthService logout implementation.
   */
  protected async logout(): Promise<void> {
    try {
      await this.authService.logout();
    } catch (error) {
      console.error('Failed to sign out:', error);

      this.toast.error('Unable to sign out. Please try again.');
    }
  }

  /**
   * Delete a resource.
   */

  /**
   * Show a Hot Toast confirmation before deleting
   * a resource.
   */
  /**
   * Show a Hot Toast confirmation before deleting
   * a resource.
   */
  protected deleteResource(resource: Resource): void {
    this.toast.show(DeleteConfirmationComponent, {
      position: 'top-center',

      // Keep the confirmation open until the
      // administrator chooses Cancel or Delete.
      autoClose: false,
      dismissible: false,

      // Use Hot Toast's normal white toast theme.
      theme: 'toast',

      // The Hot Toast itself is the confirmation card.
      style: {
        width: '360px',
        maxWidth: 'calc(100vw - 32px)',
        padding: '20px',
        marginTop: '70px',
        background: '#FBF5DD',
        color: '#032D42',
      },

      data: {
        title: 'Delete resource?',
        message: `${resource.name} will be permanently deleted.`,

        onConfirm: async () => {
          await this.confirmDeleteResource(resource);
        },
      },
    });
  }

  /**
   * Delete the resource after confirmation.
   */
  private async confirmDeleteResource(resource: Resource): Promise<void> {
    this.saving.set(true);
    this.error.set(null);

    try {
      await this.resourceStore.deleteResource(resource.id);

      // Clear the form if the deleted resource
      // was currently being edited.
      if (this.editingId() === resource.id) {
        this.resetForm();
      }

      await this.loadData();

      this.toast.success('Resource deleted successfully.');
    } catch (error) {
      console.error('Failed to delete resource:', error);

      this.toast.error('Unable to delete resource. Please try again.');

      throw error;
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Reset the form to its default values.
   */
  private resetForm(): void {
    this.lastVerifiedAt.set(null);
    this.previousDescription.set(null);
    this.editingId.set(null);
    this.form = this.createEmptyForm();
  }

  /**
   * Create default values for a new resource.
   */
  private createEmptyForm() {
    return {
      name: '',
      slug: '',
      description: '',

      categoryId: '',

      locationId: '',

      organizationId: '',

      resourceType: '',

      website: '',
      phone: '',
      email: '',

      online: false,

      alwaysAvailable: false,
      byAppointment: false,

      free: true,
      costDescription: '',

      tags: '',

      status: 'draft' as ResourceStatus,

      verified: false,
      featured: false,

      hours: hoursFrom(undefined),

      eventStart: '',
      eventEnd: '',

      eligibility: '',
      documentsNeeded: '',
      howToApply: '',
      applyUrl: '',
      languages: '',
      serviceArea: '',
      sourceUrl: '',
      // New resources start in the admin's own country.
      country: this.countryService.country() as 'US' | 'CM' | 'WORLD',

      checkedToday: false,
    };
  }

  /**
   * Convert values such as "food-assistance"
   * into readable labels such as "Food Assistance".
   */
  protected formatLabel(value: string): string {
    return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
