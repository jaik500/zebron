import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { bookingErrorMessage } from '../../../appointments/booking/booking.service';
import { AppointmentBusinessSummary, AppointmentSetupService, AppointmentsOverview } from '../../../appointments/setup/appointment-setup.service';

/**
 * Admin → Online booking: every organization with the Appointments
 * application (Zebron's own included). Review new businesses, open their
 * booking page or settings, turn online booking off, or suspend a spam
 * business. Also today's platform email usage (Resend free plan: 100 a day).
 */
@Component({
  selector: 'zb-appointments-admin',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule, MatMenuModule, MatProgressSpinnerModule, RouterLink],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50 pb-12">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
          <a routerLink="/admin" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15" aria-label="Admin dashboard" title="Admin dashboard">
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <div class="min-w-0 flex-1">
            <h1 class="text-xl font-semibold">Online booking</h1>
            <p class="text-sm text-white/85">Organizations using Appointments, their booking pages and bookings. Review new businesses and suspend spam.</p>
          </div>
          <button type="button" (click)="load()" class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/40 px-3 text-sm font-semibold hover:bg-white/15">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">refresh</mat-icon>Refresh
          </button>
        </div>
      </header>

      <div class="mx-auto max-w-6xl px-3 py-4 sm:px-6">
        @if (loading()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <p class="rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ error() }}</p>
        } @else if (overview(); as data) {
          <!-- Totals -->
          <section class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Businesses</p>
              <p class="mt-1 text-2xl font-semibold text-slate-900">{{ data.businesses.length }}</p>
              <p class="text-xs text-slate-500">{{ live() }} taking bookings</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Bookings, last 30 days</p>
              <p class="mt-1 text-2xl font-semibold text-slate-900">{{ totalRecent() }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Upcoming bookings</p>
              <p class="mt-1 text-2xl font-semibold text-slate-900">{{ totalUpcoming() }}</p>
            </div>
            <div class="rounded-xl border bg-white p-4" [class]="emailShare() >= 0.8 ? 'border-amber-300' : 'border-slate-200'">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Emails today (all of Zebron)</p>
              <p class="mt-1 text-2xl font-semibold" [class]="emailShare() >= 0.8 ? 'text-amber-700' : 'text-slate-900'">{{ data.email.sentToday }} / {{ data.email.dailyLimit }}</p>
              <p class="text-xs text-slate-500">{{ data.email.waiting }} waiting to send</p>
            </div>
          </section>

          <!-- Businesses -->
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_90px_110px_44px] gap-3 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-teal-900 md:grid">
              <span>Business</span><span>Booking page</span><span class="text-right">30 days</span><span class="text-right">Upcoming</span><span>Status</span><span></span>
            </div>
            @for (item of data.businesses; track item.organizationId) {
              <div class="grid grid-cols-[minmax(0,1fr)_44px] gap-x-3 gap-y-1 border-t border-slate-100 px-4 py-3 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_90px_90px_110px_44px] md:items-center">
                <div class="min-w-0">
                  <p class="truncate font-medium text-slate-900">{{ item.businessName || item.organizationName }}</p>
                  <p class="truncate text-xs text-slate-500">
                    {{ item.organizationName }}@if (item.createdAt) { · joined {{ item.createdAt | date: 'mediumDate' }} }
                    · {{ item.services }} services · {{ item.staff }} staff
                  </p>
                </div>
                <div class="order-last col-span-2 min-w-0 md:order-none md:col-span-1">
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
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="statusClass(item)">{{ statusLabel(item) }}</span>
                </span>
                <div class="row-span-1 flex justify-end md:row-auto">
                  <button mat-icon-button type="button" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for ' + (item.businessName || item.organizationName)">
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
                    } @else {
                      <button mat-menu-item type="button" (click)="act(item, 'application-on')"><mat-icon>event_available</mat-icon>Turn online booking back on</button>
                    }
                    @if (item.organizationStatus === 'suspended') {
                      <button mat-menu-item type="button" (click)="act(item, 'reactivate')"><mat-icon>restore</mat-icon>Reactivate organization</button>
                    } @else {
                      <button mat-menu-item type="button" class="!text-red-700" (click)="act(item, 'suspend')"><mat-icon class="!text-red-700">block</mat-icon>Suspend organization (spam)</button>
                    }
                  </mat-menu>
                </div>
                <p class="col-span-2 text-xs text-slate-500 md:hidden">
                  {{ item.bookingsLast30Days }} bookings in 30 days · {{ item.upcomingBookings }} upcoming ·
                  <span class="rounded-full px-2 py-0.5 font-semibold" [class]="statusClass(item)">{{ statusLabel(item) }}</span>
                </p>
              </div>
            } @empty {
              <p class="px-4 py-8 text-center text-sm text-slate-500">
                No organization has Appointments yet. Add it to an organization through its applications (Admin → Organizations).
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

  protected readonly live = computed(() => (this.overview()?.businesses ?? []).filter((item) => this.isLive(item)).length);
  protected readonly totalRecent = computed(() => (this.overview()?.businesses ?? []).reduce((sum, item) => sum + item.bookingsLast30Days, 0));
  protected readonly totalUpcoming = computed(() => (this.overview()?.businesses ?? []).reduce((sum, item) => sum + item.upcomingBookings, 0));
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
