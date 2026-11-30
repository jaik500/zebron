import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BookingLanguageComponent } from './booking-language.component';
import { BookingPage, BookingService, ManageKey, ManagedAppointment, bookingErrorMessage } from './booking.service';
import { calendarFile, dateInZone, differentTimeZone, downloadCalendarFile, whenOf } from './booking-time';
import { SlotPickerComponent } from './slot-picker.component';

/**
 * Appointments: the guest's own booking, from the private link in their
 * email (/book/{address}/manage/{appointmentId}?t=…). Cancel, or move it
 * to another time, up to the business's cutoff.
 */
@Component({
  selector: 'zb-booking-manage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink, TranslatePipe, BookingLanguageComponent, SlotPickerComponent],
  template: `
    <div class="min-h-screen bg-slate-50">
      @if (loading()) {
        <div class="flex justify-center py-24"><mat-spinner diameter="40" /></div>
      } @else if (pageError()) {
        <div class="mx-auto max-w-md px-4 py-24 text-center">
          <mat-icon class="!h-12 !w-12 text-5xl text-slate-400">link_off</mat-icon>
          <p class="mt-4 text-lg text-slate-700">{{ pageError() | t }}</p>
        </div>
      } @else if (page(); as page) {
        <header class="bg-teal-800 text-white">
          <div class="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4">
            @if (page.business.logoUrl) {
              <img [src]="page.business.logoUrl" alt="" class="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-1" />
            }
            <div class="min-w-0 flex-1">
              <h1 class="truncate text-lg font-semibold sm:text-xl">{{ page.business.name }}</h1>
              <p class="text-xs text-teal-100 sm:text-sm">{{ 'Your appointment' | t }}</p>
            </div>
            @if (page.business.phone) {
              <a mat-icon-button [href]="'tel:' + page.business.phone" class="!text-white" [attr.aria-label]="'Call' | t">
                <mat-icon>call</mat-icon>
              </a>
            }
            <zb-booking-language />
          </div>
        </header>

        @if (appointment(); as item) {
          <main class="mx-auto max-w-3xl px-3 py-4 sm:px-4 lg:py-6">
            <section class="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div class="mb-3 flex items-center gap-2">
                <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="statusClass()">{{ statusLabel() | t }}</span>
              </div>
              <p class="text-lg font-semibold text-slate-900" [class.line-through]="item.status === 'cancelled'">{{ when(item.start) }}</p>
              <p class="mt-1 text-sm text-slate-700">{{ item.serviceName }}@if (item.staffName) { · {{ 'With {0}' | t: [item.staffName] }} }</p>
              @if (item.location === 'video') {
                <p class="mt-1 flex items-center gap-1 text-sm text-slate-600">
                  <mat-icon class="!h-4 !w-4 text-base" aria-hidden="true">videocam</mat-icon>{{ 'Online' | t }}
                </p>
                @if (item.meetingUrl && item.status !== 'cancelled') {
                  <a mat-flat-button color="primary" class="mt-3" [href]="item.meetingUrl" target="_blank" rel="noopener">
                    <mat-icon>videocam</mat-icon>{{ 'Join the meeting' | t }}
                  </a>
                }
              } @else if (item.location === 'phone') {
                <p class="mt-1 flex items-center gap-1 text-sm text-slate-600">
                  <mat-icon class="!h-4 !w-4 text-base" aria-hidden="true">call</mat-icon>{{ 'By phone: the business will call you.' | t }}
                </p>
              } @else if (page.business.address) {
                <p class="mt-1 text-sm text-slate-500">{{ page.business.address }}</p>
              }

              @if (notice()) {
                <p class="mt-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-900" role="status">{{ notice() | t }}</p>
              }
              @if (actionError()) {
                <p class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{{ actionError() | t }}</p>
              }

              @if (item.canChange && mode() === 'view') {
                <div class="mt-5 flex flex-wrap gap-2">
                  @if (item.status !== 'cancelled') {
                    <button mat-stroked-button type="button" (click)="addToCalendar(item)"><mat-icon>event</mat-icon>{{ 'Add to calendar' | t }}</button>
                  }
                  @if (item.canReschedule) {
                    <button mat-stroked-button type="button" (click)="mode.set('reschedule')"><mat-icon>edit_calendar</mat-icon>{{ 'Change time' | t }}</button>
                  }
                  <button mat-stroked-button type="button" color="warn" (click)="mode.set('cancel')"><mat-icon>event_busy</mat-icon>{{ 'Cancel appointment' | t }}</button>
                </div>
              } @else if (!item.canChange && item.reason === 'cutoff') {
                <p class="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  {{ 'It’s less than {0} hours before your appointment, so it can’t be changed online. Please call {1}.' | t: [page.business.cancellationCutoffHours, page.business.name] }}
                  @if (page.business.phone) { <a class="font-semibold underline" [href]="'tel:' + page.business.phone">{{ page.business.phone }}</a> }
                </p>
              }

              @if (mode() === 'cancel') {
                <div class="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
                  <p class="text-sm text-red-900">{{ 'Cancel this appointment? The time will be offered to other people.' | t }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button mat-flat-button color="warn" type="button" [disabled]="working()" (click)="cancel()">{{ 'Yes, cancel it' | t }}</button>
                    <button mat-button type="button" [disabled]="working()" (click)="mode.set('view')">{{ 'Keep it' | t }}</button>
                  </div>
                </div>
              }
            </section>

            @if (mode() === 'reschedule' && service(); as service) {
              <section class="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <h2 class="mb-3 text-lg font-semibold text-slate-900">{{ 'Choose a new time' | t }}</h2>
                <zb-slot-picker
                  [slug]="page.business.slug"
                  [serviceId]="service.id"
                  [staffId]="item.staffChosen ? item.staffId : 'any'"
                  [timeZone]="page.business.timeZone"
                  [maxAdvanceDays]="page.business.maxAdvanceDays"
                  [manage]="key()"
                  [(selected)]="newStart"
                  [(date)]="newDate"
                />
                @if (otherZone()) {
                  <p class="mt-3 text-xs text-slate-500">{{ 'Times are shown in the business’s time zone ({0}).' | t: [page.business.timeZone] }}</p>
                }
                <div class="mt-5 flex flex-wrap justify-end gap-2">
                  <button mat-button type="button" [disabled]="working()" (click)="mode.set('view')">{{ 'Back' | t }}</button>
                  <button mat-flat-button color="primary" type="button" [disabled]="!newStart() || working()" (click)="reschedule(item)">{{ 'Move my appointment' | t }}</button>
                </div>
              </section>
            }

            <p class="mt-6 text-center">
              <a mat-button [routerLink]="['/book', page.business.slug]">{{ 'Book another appointment' | t }}</a>
            </p>
          </main>
        }

        <footer class="py-6 text-center text-xs text-slate-400">
          {{ 'Online booking by' | t }} <a routerLink="/" class="font-medium text-slate-500 hover:underline">Zebron</a>
        </footer>
      }
    </div>
  `,
})
export class BookingManageComponent {
  private readonly booking = inject(BookingService);
  private readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute).snapshot;

  protected readonly key = signal<ManageKey>({
    slug: this.route.paramMap.get('slug') ?? '',
    appointmentId: this.route.paramMap.get('appointmentId') ?? '',
    token: this.route.queryParamMap.get('t') ?? '',
  });

  protected readonly page = signal<BookingPage | null>(null);
  protected readonly appointment = signal<ManagedAppointment | null>(null);
  protected readonly loading = signal(true);
  protected readonly pageError = signal('');
  protected readonly mode = signal<'view' | 'cancel' | 'reschedule'>('view');
  protected readonly working = signal(false);
  protected readonly notice = signal('');
  protected readonly actionError = signal('');
  protected readonly newStart = signal<number | null>(null);
  protected readonly newDate = signal('');

  protected readonly service = computed(() => this.page()?.services.find((item) => item.id === this.appointment()?.serviceId) ?? null);
  protected readonly otherZone = computed(() => differentTimeZone(this.page()?.business.timeZone ?? ''));

  protected readonly statusLabel = computed(() => {
    switch (this.appointment()?.status) {
      case 'confirmed': return 'Confirmed';
      case 'pending': return 'Waiting for confirmation';
      case 'cancelled': return 'Cancelled';
      case 'completed': return 'Completed';
      case 'no_show': return 'Missed';
      default: return '';
    }
  });
  protected readonly statusClass = computed(() => {
    switch (this.appointment()?.status) {
      case 'confirmed': return 'bg-teal-100 text-teal-800';
      case 'pending': return 'bg-amber-100 text-amber-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [page, appointment] = await Promise.all([this.booking.page(this.key().slug), this.booking.managed(this.key())]);
      this.page.set(page);
      this.appointment.set(appointment);
      this.newDate.set(dateInZone(appointment.start, page.business.timeZone));
    } catch (error) {
      this.pageError.set(bookingErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async cancel(): Promise<void> {
    await this.run(async () => {
      this.appointment.set(await this.booking.cancel(this.key()));
      this.notice.set('Your appointment is cancelled. We’ve sent you an email.');
    });
  }

  protected async reschedule(item: ManagedAppointment): Promise<void> {
    const start = this.newStart();
    if (!start) return;
    await this.run(async () => {
      this.appointment.set(await this.booking.reschedule(this.key(), start, item.staffChosen ? item.staffId : 'any'));
      this.newStart.set(null);
      this.notice.set('Your appointment was moved. We’ve sent you an email.');
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.working.set(true);
    this.actionError.set('');
    this.notice.set('');
    try {
      await action();
      this.mode.set('view');
    } catch (error) {
      this.actionError.set(bookingErrorMessage(error));
    } finally {
      this.working.set(false);
    }
  }

  protected when(start: number): string {
    return whenOf(start, this.page()?.business.timeZone ?? 'UTC', this.i18n.language());
  }

  protected addToCalendar(item: ManagedAppointment): void {
    const business = this.page()?.business;
    downloadCalendarFile(
      calendarFile({
        title: `${item.serviceName} · ${business?.name ?? ''}`,
        start: item.start,
        end: item.end,
        location: item.location === 'video' ? item.meetingUrl : item.location === 'phone' ? this.i18n.t('By phone') : business?.address ?? '',
        description: [item.staffName ? `${this.i18n.t('With')} ${item.staffName}` : '', business?.phone ?? ''].filter(Boolean).join('\n'),
        uid: item.appointmentId,
      }),
      'appointment.ics',
    );
  }
}
