import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { LIST_FILTER, ListFilter } from '../../../../shared/list-filter';

import { bookingErrorMessage } from '../../../appointments/booking/booking.service';
import { AppointmentBusinessSummary, AppointmentSetupService, AppointmentsOverview } from '../../../appointments/setup/appointment-setup.service';

/**
 * Admin → Online booking: every organization with the Appointments
 * application (Zebron's own included). Review new businesses, open their
 * booking page or settings, turn online booking off, or suspend a spam
 * business. Also today's platform email usage (Resend free plan: 100 a day).
 */
type StatusKey = 'live' | 'not_set_up' | 'page_off' | 'booking_off' | 'suspended' | 'other';

@Component({
  selector: 'zb-appointments-admin',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ListFilter],
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule, MatMenuModule, MatProgressSpinnerModule, RouterLink, ...LIST_FILTER],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50 pb-12">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:flex-wrap sm:gap-3 sm:px-6 sm:py-4">
          <a routerLink="/admin" class="zb-back-nav hidden h-9 w-9 sm:inline-flex shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15" aria-label="Admin dashboard" title="Admin dashboard">
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <div class="min-w-0 flex-1">
            <h1 class="truncate text-lg font-semibold sm:text-xl">Online booking</h1>
            <p class="hidden text-sm text-white/85 sm:block">Organizations using Appointments, their booking pages and bookings. Review new businesses and suspend spam.</p>
          </div>
          <!-- On phones: icons only (the labels stay for screen readers) -->
          <button type="button" (click)="openAdd()" aria-label="Add online booking" title="Add online booking"
            class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white px-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 sm:px-3">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">add</mat-icon><span class="max-sm:hidden">Add online booking</span>
          </button>
          <button type="button" (click)="load()" aria-label="Refresh" title="Refresh"
            class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">refresh</mat-icon><span class="max-sm:hidden">Refresh</span>
          </button>
        </div>
      </header>

      <div class="mx-auto max-w-6xl px-3 py-4 sm:px-6">
        @if (loading()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <p class="rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ error() }}</p>
        } @else if (overview(); as data) {
          <!-- Add online booking to an organization -->
          @if (adding()) {
            <section class="mb-4 rounded-xl border border-teal-300 bg-white p-4 shadow-sm" aria-labelledby="add-booking-title">
              <div class="flex items-start gap-3">
                <mat-icon class="mt-0.5 text-teal-700" aria-hidden="true">event_available</mat-icon>
                <div class="min-w-0 flex-1">
                  <h2 id="add-booking-title" class="font-semibold text-slate-900">Add online booking to an organization</h2>
                  <p class="text-sm text-slate-600">
                    Gives the organization the Appointments application (its owners are emailed). Then set up its booking page, staff and services.
                    For Zebron's own bookings, choose Zebron's organization and use the booking address <b>zebron</b>.
                  </p>
                </div>
                <button mat-icon-button type="button" (click)="adding.set(false)" aria-label="Close"><mat-icon>close</mat-icon></button>
              </div>
              @if (data.otherOrganizations.length) {
                <div class="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input type="search" class="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" placeholder="Find an organization"
                    [ngModel]="addSearch()" (ngModelChange)="addSearch.set($event)" aria-label="Find an organization" />
                </div>
                <div class="mt-2 max-h-64 overflow-y-auto rounded-lg border border-slate-200" role="listbox" aria-label="Organizations without online booking">
                  @for (organization of addChoices(); track organization.organizationId) {
                    <button type="button" role="option" [attr.aria-selected]="addChoice() === organization.organizationId"
                      (click)="addChoice.set(organization.organizationId)"
                      class="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0"
                      [class]="addChoice() === organization.organizationId ? 'bg-teal-50 font-semibold text-teal-900' : 'hover:bg-slate-50'">
                      <span class="truncate">{{ organization.organizationName }}</span>
                      @if (organization.organizationStatus !== 'active') {
                        <span class="shrink-0 text-xs text-slate-500">{{ organization.organizationStatus }}</span>
                      }
                    </button>
                  } @empty {
                    <p class="px-3 py-4 text-center text-sm text-slate-500">No organization matches.</p>
                  }
                </div>
                <div class="mt-3 flex justify-end gap-2">
                  <button mat-button type="button" (click)="adding.set(false)">Cancel</button>
                  <button mat-flat-button color="primary" type="button" [disabled]="!addChoice() || addBusy()" (click)="addBooking()">
                    {{ addBusy() ? 'Adding…' : 'Add online booking' }}
                  </button>
                </div>
              } @else {
                <p class="mt-3 text-sm text-slate-600">Every organization already has online booking. Create an organization first (Admin → Organizations).</p>
              }
            </section>
          }

          <!-- Totals (for the businesses shown) -->
          <!-- One compact row of four on phones (short labels), larger tiles from sm up -->
          <section class="mb-3 grid grid-cols-4 gap-1.5 sm:mb-4 sm:grid-cols-2 sm:gap-3 md:grid-cols-4">
            <button type="button" (click)="status.set(status() === 'live' ? 'all' : 'live')"
              class="rounded-lg border bg-white px-2 py-1.5 text-left transition hover:border-teal-500 sm:rounded-xl sm:p-4"
              [class]="status() === 'live' ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'"
              [attr.aria-pressed]="status() === 'live'" title="Show only businesses taking bookings">
              <p class="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">Businesses</p>
              <p class="text-lg font-semibold leading-tight text-slate-900 sm:mt-1 sm:text-2xl">{{ shown().length }}@if (shown().length !== data.businesses.length) { <span class="text-xs font-normal text-slate-500 sm:text-base"> / {{ data.businesses.length }}</span> }</p>
              <p class="hidden text-xs text-slate-500 sm:block">{{ live() }} taking bookings</p>
            </button>
            <div class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 sm:rounded-xl sm:p-4" title="Bookings made in the last 30 days">
              <p class="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs"><span class="sm:hidden">30 days</span><span class="max-sm:hidden">Bookings, last 30 days</span></p>
              <p class="text-lg font-semibold leading-tight text-slate-900 sm:mt-1 sm:text-2xl">{{ totalRecent() }}</p>
            </div>
            <div class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 sm:rounded-xl sm:p-4" title="Upcoming bookings">
              <p class="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs"><span class="sm:hidden">Upcoming</span><span class="max-sm:hidden">Upcoming bookings</span></p>
              <p class="text-lg font-semibold leading-tight text-slate-900 sm:mt-1 sm:text-2xl">{{ totalUpcoming() }}</p>
            </div>
            <div class="rounded-lg border bg-white px-2 py-1.5 sm:rounded-xl sm:p-4" [class]="emailShare() >= 0.8 ? 'border-amber-300' : 'border-slate-200'"
              [title]="'Emails sent today by all of Zebron; ' + data.email.waiting + ' waiting to send'">
              <p class="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs"><span class="sm:hidden">Emails</span><span class="max-sm:hidden">Emails today (all of Zebron)</span></p>
              <p class="text-lg font-semibold leading-tight sm:mt-1 sm:text-2xl" [class]="emailShare() >= 0.8 ? 'text-amber-700' : 'text-slate-900'">{{ data.email.sentToday }}<span class="text-xs font-normal text-slate-500 sm:text-2xl sm:font-semibold sm:text-current">/{{ data.email.dailyLimit }}</span></p>
              <p class="hidden text-xs text-slate-500 sm:block">{{ data.email.waiting }} waiting to send</p>
            </div>
          </section>

          <!-- Filters -->
          <section class="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
            <label class="flex min-w-0 items-center gap-2 lg:flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 focus-within:border-teal-600">
              <mat-icon class="text-slate-400" aria-hidden="true">search</mat-icon>
              <input type="search" class="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="Search business, organization or booking address"
                [ngModel]="search()" (ngModelChange)="search.set($event)" aria-label="Search businesses" />
            </label>
            <!-- Status buttons, with the dropdowns on the same line to their right -->
            <div class="flex min-w-0 items-center gap-2">
            <div class="flex min-w-0 flex-1 flex-wrap gap-1.5" role="group" aria-label="Status">
              @for (option of statusOptions(); track option.key) {
                <button type="button" (click)="status.set(option.key)" [attr.aria-pressed]="status() === option.key"
                  class="rounded-full border px-3 py-1 text-xs font-semibold transition"
                  [class]="status() === option.key ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600'">
                  {{ option.label }} <span class="opacity-75">{{ option.count }}</span>
                </button>
              }
            </div>
            <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
              <select class="max-w-[8.5rem] rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs sm:max-w-none sm:px-2 sm:py-1.5 sm:text-sm" [ngModel]="activity()" (ngModelChange)="activity.set($event)" aria-label="Activity">
                <option value="all">Any activity</option>
                <option value="booked">Bookings in last 30 days</option>
                <option value="none">No bookings in 30 days</option>
                <option value="new">Joined in last 30 days</option>
              </select>
              <select class="max-w-[8.5rem] rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs sm:max-w-none sm:px-2 sm:py-1.5 sm:text-sm" [ngModel]="sort()" (ngModelChange)="sort.set($event)" aria-label="Sort">
                <option value="newest">Newest first</option>
                <option value="recent">Most bookings (30 days)</option>
                <option value="upcoming">Most upcoming</option>
                <option value="name">Name A–Z</option>
              </select>
              @if (filtering()) {
                <button type="button" class="rounded px-1.5 text-xs font-semibold text-teal-700 hover:underline sm:text-sm" (click)="resetFilters()">Clear</button>
              }
            </div>
            </div>
          </section>
          <zb-filter-chips [shown]="shown().length" [total]="data.businesses.length" [hint]="false" />

          <!-- Businesses -->
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_90px_110px_44px] gap-3 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-teal-900 md:grid">
              <span>Business</span><span>Booking page</span><span class="text-right">30 days</span><span class="text-right">Upcoming</span><span>Status</span><span></span>
            </div>
            @for (item of shown(); track item.organizationId) {
              <div class="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-x-2 gap-y-0.5 border-t border-slate-100 px-3 py-2 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_90px_110px_44px] md:gap-x-3 md:px-4 md:py-3">
                <div class="min-w-0">
                  <p class="truncate font-medium text-slate-900">{{ item.businessName || item.organizationName }}</p>
                  <p class="truncate text-xs text-slate-500">
                    <span [zbFilterValue]="{ field: 'organization', fieldLabel: 'Organization', value: item.organizationName }">{{ item.organizationName }}</span><span class="max-md:hidden">@if (item.createdAt) { · joined {{ item.createdAt | date: 'mediumDate' }} }</span>
                    · {{ item.services }} services · {{ item.staff }} staff
                  </p>
                </div>
                <div class="hidden min-w-0 md:block">
                  @if (item.slug) {
                    <a [href]="'/book/' + item.slug" target="_blank" rel="noopener" class="truncate text-teal-700 hover:underline">/book/{{ item.slug }}</a>
                    @if (!item.bookingPageOn) { <span class="ml-1 text-xs text-slate-500">(off)</span> }
                  } @else {
                    <span class="text-xs text-slate-500">Not set up yet</span>
                  }
                </div>
                <span class="hidden text-right tabular-nums md:block">{{ item.bookingsLast30Days }}</span>
                <span class="hidden text-right tabular-nums md:block">{{ item.upcomingBookings }}</span>
                <span class="hidden md:block">
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="statusClass(item)"
                    [zbFilterValue]="{ field: 'status', fieldLabel: 'Status', value: statusKey(item), valueLabel: statusLabel(item) }">{{ statusLabel(item) }}</span>
                </span>
                <div class="row-span-2 flex justify-end md:row-span-1">
                  <button mat-icon-button type="button" class="max-md:!h-9 max-md:!w-9 max-md:!p-1.5" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for ' + (item.businessName || item.organizationName)">
                    <mat-icon>more_vert</mat-icon>
                  </button>
                  <mat-menu #menu="matMenu">
                    <a mat-menu-item [routerLink]="['/partner/org', item.organizationId, 'appointments', 'settings']"><mat-icon>settings</mat-icon>Booking settings</a>
                    @if (item.slug) {
                      <a mat-menu-item [href]="'/book/' + item.slug" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon>Open booking page</a>
                    }
                    <a mat-menu-item [routerLink]="['/admin/organizations']" [queryParams]="{ q: item.organizationName }"><mat-icon>domain</mat-icon>Organization in Admin</a>
                    @if (item.applicationStatus === 'active') {
                      <button mat-menu-item type="button" (click)="act(item, 'application-off')"><mat-icon>event_busy</mat-icon>Turn off online booking</button>
                    } @else if (item.applicationStatus === 'suspended') {
                      <button mat-menu-item type="button" (click)="act(item, 'application-on')"><mat-icon>event_available</mat-icon>Turn online booking back on</button>
                    } @else {
                      <button mat-menu-item type="button" (click)="finishAdding(item)"><mat-icon>event_available</mat-icon>Finish adding online booking</button>
                    }
                    @if (item.organizationStatus === 'suspended') {
                      <button mat-menu-item type="button" (click)="act(item, 'reactivate')"><mat-icon>restore</mat-icon>Reactivate organization</button>
                    } @else {
                      <button mat-menu-item type="button" class="!text-red-700" (click)="act(item, 'suspend')"><mat-icon class="!text-red-700">block</mat-icon>Suspend organization (spam)</button>
                    }
                  </mat-menu>
                </div>
                <!-- Phones: page, counts and status on one line -->
                <p class="flex min-w-0 items-center gap-1.5 truncate text-xs text-slate-500 md:hidden">
                  <span class="shrink-0 rounded-full px-1.5 py-px text-[11px] font-semibold" [class]="statusClass(item)">{{ statusLabel(item) }}</span>
                  @if (item.slug) {
                    <a [href]="'/book/' + item.slug" target="_blank" rel="noopener" class="min-w-0 truncate text-teal-700">/book/{{ item.slug }}</a>
                  }
                  <span class="shrink-0">· {{ item.bookingsLast30Days }} in 30d · {{ item.upcomingBookings }} upcoming</span>
                </p>
              </div>
            } @empty {
              <p class="px-4 py-8 text-center text-sm text-slate-500">
                @if (data.businesses.length) {
                  No businesses match these filters. <button type="button" class="font-semibold text-teal-700 underline" (click)="resetFilters()">Clear filters</button>
                } @else {
                  No organization has online booking yet.
                <button type="button" class="font-semibold text-teal-700 underline" (click)="openAdd()">Add online booking to an organization</button>,
                Zebron's own included.
                }
              </p>
            }
          </section>
          @if (message()) {
            <p class="mt-3 rounded-lg p-3 text-sm" [class]="messageIsError() ? 'bg-red-50 text-red-800' : 'bg-teal-50 text-teal-900'" role="status">{{ message() }}</p>
          }
          <p class="mt-4 text-xs text-slate-500">
            Turning off online booking affects only Appointments (the owners are emailed). Suspending an organization stops everything it has on Zebron,
            including its booking page and booking links. Booking emails always send confirmations; reminders and business notices wait for room in the daily limit.
          </p>
        }
      </div>
    </main>
  `,
})
export class AppointmentsAdminComponent {
  private readonly setup = inject(AppointmentSetupService);

  protected readonly overview = signal<AppointmentsOverview | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly messageIsError = signal(false);

  protected readonly listFilter = inject(ListFilter);

  // Add online booking to an organization
  protected readonly adding = signal(false);
  protected readonly addSearch = signal('');
  protected readonly addChoice = signal('');
  protected readonly addBusy = signal(false);
  protected readonly addChoices = computed(() => {
    const query = this.addSearch().trim().toLowerCase();
    return (this.overview()?.otherOrganizations ?? []).filter((organization) => !query || organization.organizationName.toLowerCase().includes(query));
  });
  protected readonly search = signal('');
  protected readonly status = signal<StatusKey | 'all'>('all');
  protected readonly activity = signal<'all' | 'booked' | 'none' | 'new'>('all');
  protected readonly sort = signal<'newest' | 'recent' | 'upcoming' | 'name'>('newest');

  protected readonly filtering = computed(() =>
    !!this.search().trim() || this.status() !== 'all' || this.activity() !== 'all' || this.listFilter.active(),
  );

  /** Everything but the status buttons, so their counts follow the other filters. */
  private readonly beforeStatus = computed(() => {
    const query = this.search().trim().toLowerCase();
    const activity = this.activity();
    const monthAgo = Date.now() - 30 * 86400000;
    const items = (this.overview()?.businesses ?? []).filter((item) => {
      if (query && ![item.businessName, item.organizationName, item.slug].some((text) => text.toLowerCase().includes(query))) return false;
      if (activity === 'booked' && !item.bookingsLast30Days) return false;
      if (activity === 'none' && item.bookingsLast30Days) return false;
      if (activity === 'new' && (item.createdAt ?? 0) < monthAgo) return false;
      return true;
    });
    return this.listFilter.apply(items, (item, field) =>
      field === 'status' ? this.statusKey(item) : field === 'organization' ? item.organizationName : null,
    );
  });

  protected readonly statusOptions = computed(() => {
    const items = this.beforeStatus();
    const count = (key: StatusKey) => items.filter((item) => this.statusKey(item) === key).length;
    const options: { key: StatusKey | 'all'; label: string; count: number }[] = [
      { key: 'all', label: 'All', count: items.length },
      { key: 'live', label: 'Live', count: count('live') },
      { key: 'not_set_up', label: 'Not set up', count: count('not_set_up') },
      { key: 'page_off', label: 'Page off', count: count('page_off') },
      { key: 'booking_off', label: 'Booking off', count: count('booking_off') },
      { key: 'suspended', label: 'Suspended', count: count('suspended') },
    ];
    // Hide empty statuses, but keep the chosen one so it can be switched off.
    return options.filter((option) => option.key === 'all' || option.count > 0 || option.key === this.status());
  });

  protected readonly shown = computed(() => {
    const status = this.status();
    const items = this.beforeStatus().filter((item) => status === 'all' || this.statusKey(item) === status);
    const name = (item: AppointmentBusinessSummary) => (item.businessName || item.organizationName).toLowerCase();
    const sorters: Record<string, (a: AppointmentBusinessSummary, b: AppointmentBusinessSummary) => number> = {
      newest: (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
      recent: (a, b) => b.bookingsLast30Days - a.bookingsLast30Days,
      upcoming: (a, b) => b.upcomingBookings - a.upcomingBookings,
      name: (a, b) => name(a).localeCompare(name(b)),
    };
    return [...items].sort(sorters[this.sort()]);
  });

  protected readonly live = computed(() => this.shown().filter((item) => this.isLive(item)).length);
  protected readonly totalRecent = computed(() => this.shown().reduce((sum, item) => sum + item.bookingsLast30Days, 0));
  protected readonly totalUpcoming = computed(() => this.shown().reduce((sum, item) => sum + item.upcomingBookings, 0));
  protected readonly emailShare = computed(() => {
    const email = this.overview()?.email;
    return email ? email.sentToday / email.dailyLimit : 0;
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.overview.set(await this.setup.overview());
    } catch (error) {
      this.error.set(bookingErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected openAdd(): void {
    this.addSearch.set('');
    this.addChoice.set('');
    this.adding.set(true);
  }

  protected async addBooking(): Promise<void> {
    const organizationId = this.addChoice();
    const organization = this.overview()?.otherOrganizations.find((item) => item.organizationId === organizationId);
    if (!organization) return;
    this.addBusy.set(true);
    try {
      await this.setup.setApplicationStatus(organizationId, 'add', '');
      this.adding.set(false);
      this.showMessage(`Online booking added to ${organization.organizationName}. Open ⋮ → Booking settings on its row to set it up.`, false);
      await this.load();
    } catch (error) {
      this.showMessage(bookingErrorMessage(error), true);
    } finally {
      this.addBusy.set(false);
    }
  }

  /** The application exists but isn't active (provisioning failed or was interrupted): provision it again. */
  protected async finishAdding(item: AppointmentBusinessSummary): Promise<void> {
    try {
      await this.setup.setApplicationStatus(item.organizationId, 'add', '');
      this.showMessage(`Online booking is active for ${item.businessName || item.organizationName}.`, false);
      await this.load();
    } catch (error) {
      this.showMessage(bookingErrorMessage(error), true);
    }
  }

  protected resetFilters(): void {
    this.search.set('');
    this.status.set('all');
    this.activity.set('all');
    this.listFilter.clear();
  }

  protected statusKey(item: AppointmentBusinessSummary): StatusKey {
    if (item.organizationStatus !== 'active') return item.organizationStatus === 'suspended' ? 'suspended' : 'other';
    if (item.applicationStatus !== 'active') return 'booking_off';
    if (!item.slug) return 'not_set_up';
    return item.bookingPageOn ? 'live' : 'page_off';
  }

  private isLive(item: AppointmentBusinessSummary): boolean {
    return item.organizationStatus === 'active' && item.applicationStatus === 'active' && !!item.slug && item.bookingPageOn;
  }

  protected statusLabel(item: AppointmentBusinessSummary): string {
    if (item.organizationStatus !== 'active') return item.organizationStatus === 'suspended' ? 'Suspended' : item.organizationStatus;
    if (item.applicationStatus !== 'active') return 'Booking off';
    if (!item.slug) return 'Not set up';
    return item.bookingPageOn ? 'Live' : 'Page off';
  }

  protected statusClass(item: AppointmentBusinessSummary): string {
    if (item.organizationStatus === 'suspended') return 'bg-red-100 text-red-800';
    return this.isLive(item) ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-700';
  }

  protected async act(item: AppointmentBusinessSummary, action: 'application-off' | 'application-on' | 'suspend' | 'reactivate'): Promise<void> {
    const name = item.businessName || item.organizationName;
    const prompts = {
      'application-off': `Turn off online booking for ${name}? Their booking page stops working and the owners are emailed. Reason (the owners will see it):`,
      'application-on': `Turn online booking back on for ${name}? Note for the owners (optional):`,
      suspend: `Suspend ${name}? Everything the organization has on Zebron stops, including its booking page. Reason:`,
      reactivate: `Reactivate ${name}? Reason:`,
    } as const;
    const reason = typeof window === 'undefined' ? null : window.prompt(prompts[action]);
    if (reason === null) return;
    if (!reason.trim() && action !== 'application-on') {
      this.showMessage('A reason is required.', true);
      return;
    }
    try {
      if (action === 'application-off') await this.setup.setApplicationStatus(item.organizationId, 'suspend', reason.trim());
      else if (action === 'application-on') await this.setup.setApplicationStatus(item.organizationId, 'resume', reason.trim());
      else if (action === 'suspend') await this.setup.suspendOrganization(item.organizationId, reason.trim());
      else await this.setup.reactivateOrganization(item.organizationId, reason.trim());
      this.showMessage(`Done: ${name}.`, false);
      await this.load();
    } catch (error) {
      this.showMessage(bookingErrorMessage(error), true);
    }
  }

  private showMessage(text: string, isError: boolean): void {
    this.message.set(text);
    this.messageIsError.set(isError);
  }
}
