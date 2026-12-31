import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { skip } from 'rxjs';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { bookingErrorMessage } from '../booking/booking.service';
import { dateInZone, longDate, timeOf } from '../booking/booking-time';
import { AppointmentSetupService, BookingAction, BookingsList, StaffBooking, WhatsAppKind } from '../setup/appointment-setup.service';

/** The staff filter's value for the signed-in person's own appointments. */
const MINE = 'mine';
/** Under Today: this many of the coming ones. */
const NEXT_SHOWN = 5;

type View = 'requests' | 'today' | 'upcoming' | 'past' | 'cancelled';

/**
 * Appointments → Bookings (/partner/org/:organizationId/appointments):
 * requests to confirm, today's and upcoming bookings, the past 30 days and
 * cancellations. Managers and above see every booking; staff see the
 * bookings of the staff entry that has their sign-in email.
 * Data: listAppointments; actions: updateAppointmentStatus.
 */
@Component({
  selector: 'zb-appointments-bookings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink, TranslatePipe],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50 pb-12">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-6 min-h-8 py-1">
          <a [routerLink]="['/partner/org', organizationId, 'dashboard']"
            class="zb-back-nav hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 sm:inline-flex"
            [attr.aria-label]="'Dashboard' | t" [title]="'Dashboard' | t">
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <div class="min-w-0 flex-1">
            <h1 class="sr-only">{{ 'Appointments' | t }}</h1>
            @if (data()?.businessName; as name) {
              <p class="truncate text-[13px] font-medium text-white">{{ name }}</p>
            }
          </div>
          @if (data()?.slug; as slug) {
            <a [href]="'/book/' + slug" target="_blank" rel="noopener" [attr.aria-label]="'Open booking page' | t" [title]="'Open booking page' | t"
              class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">open_in_new</mat-icon><span class="max-sm:hidden">{{ 'Booking page' | t }}</span>
            </a>
          }
          @if (data()?.canManageAll) {
            <a [routerLink]="['/partner/org', organizationId, 'appointments', 'settings']" [attr.aria-label]="'Settings' | t" [title]="'Online booking settings' | t"
              class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">settings</mat-icon><span class="max-sm:hidden">{{ 'Settings' | t }}</span>
            </a>
          }
          <button type="button" (click)="load()" [attr.aria-label]="'Refresh' | t" [title]="'Refresh' | t"
            class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">refresh</mat-icon><span class="max-sm:hidden">{{ 'Refresh' | t }}</span>
          </button>
        </div>
      </header>

      <div class="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-5">
        @if (loading() && !data()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <p class="rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ error() | t }}</p>
        } @else if (data(); as list) {
          @if (!list.linkedToStaff) {
            <p class="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {{ 'Your sign-in email isn’t on any staff entry, so you have no bookings to see. Ask a manager to add it in Online booking settings → Staff.' | t }}
            </p>
          }

          <!-- Views -->
          <div class="mb-2 flex flex-wrap items-center gap-1.5" role="tablist" [attr.aria-label]="'Bookings' | t">
            @for (option of views(); track option.key) {
              <button type="button" role="tab" [attr.aria-selected]="view() === option.key" (click)="view.set(option.key)"
                class="rounded-full border px-3 py-1 text-xs font-semibold transition sm:text-sm"
                [class]="view() === option.key ? 'border-teal-700 bg-teal-700 text-white' : option.key === 'requests' && option.count ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600'">
                {{ option.label | t }} <span class="opacity-75">{{ option.count }}</span>
              </button>
            }
          </div>

          <!-- Filters -->
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <label class="flex min-w-0 flex-1 basis-48 items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1 focus-within:border-teal-600">
              <mat-icon class="!h-5 !w-5 text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
              <input type="search" class="min-w-0 flex-1 bg-transparent text-sm outline-none" [placeholder]="'Search customer, email or phone' | t"
                [ngModel]="search()" (ngModelChange)="search.set($event)" [attr.aria-label]="'Search' | t" />
            </label>
            @if (list.staff.length > 1) {
              <select class="max-w-[10rem] rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs sm:text-sm" [ngModel]="staffFilter()" (ngModelChange)="staffFilter.set($event)" [attr.aria-label]="'Staff' | t">
                <option value="">{{ 'Everyone' | t }}</option>
                @if (list.myStaffIds.length) { <option value="mine">{{ 'My appointments' | t }}</option> }
                @for (member of list.staff; track member.id) {
                  <option [value]="member.id">{{ member.name }}</option>
                }
              </select>
            }
            @if (list.services.length > 1) {
              <select class="max-w-[10rem] rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs sm:text-sm" [ngModel]="serviceFilter()" (ngModelChange)="serviceFilter.set($event)" [attr.aria-label]="'Service' | t">
                <option value="">{{ 'All services' | t }}</option>
                @for (service of list.services; track service.id) {
                  <option [value]="service.id">{{ service.name }}</option>
                }
              </select>
            }
          </div>

          @if (message()) {
            <p class="mb-3 rounded-lg p-3 text-sm" [class]="messageIsError() ? 'bg-red-50 text-red-800' : 'bg-teal-50 text-teal-900'" role="status">{{ message() }}</p>
          }

          @if (view() === 'today' && days().length && days()[0].next) {
            <p class="m-0 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 text-center text-sm text-slate-500">{{ 'No bookings today.' | t }}</p>
          }

          <!-- Bookings by day; under Today, the next ones -->
          @for (day of days(); track day.date) {
            @if (day.next) {
              <div class="mb-1 mt-6 flex items-center justify-between gap-2">
                <p class="m-0 text-sm font-bold text-navy">{{ 'Coming next' | t }}</p>
                <button type="button" class="min-h-9 text-sm font-semibold text-teal-700 hover:underline" (click)="view.set('upcoming')">{{ 'All upcoming' | t }}</button>
              </div>
            }
            <h2 class="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500 first:mt-0">{{ day.label | t }}</h2>
            <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
              @for (item of day.items; track item.appointmentId) {
                <div class="border-t border-slate-100 first:border-t-0">
                  <button type="button" class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50" (click)="toggle(item.appointmentId)" [attr.aria-expanded]="open() === item.appointmentId">
                    <span class="w-16 shrink-0 text-sm font-semibold tabular-nums text-slate-900" [class.line-through]="item.status === 'cancelled'">{{ time(item.start) }}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-sm font-medium text-slate-900">{{ item.customer.name }}</span>
                      <span class="block truncate text-xs text-slate-500">
                        {{ item.serviceName }}@if (item.staffName && list.canManageAll) { · {{ item.staffName }} } · {{ placeLabel[item.location] | t }}
                      </span>
                    </span>
                    @if (item.arrivedAt && item.status === 'confirmed') {
                      <span class="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">{{ 'Arrived' | t }}</span>
                    }
                    <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" [class]="statusClass(item.status)">{{ statusLabel(item.status) | t }}</span>
                    <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">{{ open() === item.appointmentId ? 'expand_less' : 'expand_more' }}</mat-icon>
                  </button>

                  @if (open() === item.appointmentId) {
                    <div class="border-t border-slate-100 bg-slate-50/60 px-3 py-3 text-sm">
                      <dl class="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                        <div><dt class="text-xs text-slate-500">{{ 'When' | t }}</dt><dd>{{ dayLabel(item.start) }} · {{ time(item.start) }}–{{ time(item.end) }}</dd></div>
                        <div><dt class="text-xs text-slate-500">{{ 'Where' | t }}</dt><dd>{{ placeLabel[item.location] | t }}@if (item.location === 'in_person' && list.address) { · <span translate="no">{{ list.address }}</span> }</dd></div>
                        @if (item.customer.email) {
                          <div><dt class="text-xs text-slate-500">{{ 'Email' | t }}</dt><dd><a class="break-all text-teal-700 hover:underline" [href]="'mailto:' + item.customer.email">{{ item.customer.email }}</a></dd></div>
                        }
                        @if (item.customer.phone) {
                          <div><dt class="text-xs text-slate-500">{{ 'Phone' | t }}</dt><dd><a class="text-teal-700 hover:underline" [href]="'tel:' + item.customer.phone">{{ item.customer.phone }}</a></dd></div>
                        }
                        @if (item.location === 'video' && item.meetingUrl) {
                          <div><dt class="text-xs text-slate-500">{{ 'Meeting link' | t }}</dt><dd><a class="break-all text-teal-700 hover:underline" [href]="item.meetingUrl" target="_blank" rel="noopener">{{ item.meetingUrl }}</a></dd></div>
                        }
                        @if (item.question && item.answer) {
                          <div class="sm:col-span-2"><dt class="text-xs text-slate-500">{{ item.question }}</dt><dd class="whitespace-pre-line">{{ item.answer }}</dd></div>
                        }
                        @if (item.notes) {
                          <div class="sm:col-span-2"><dt class="text-xs text-slate-500">{{ 'Notes' | t }}</dt><dd class="whitespace-pre-line">{{ item.notes }}</dd></div>
                        }
                        @if (item.status === 'cancelled') {
                          <div class="sm:col-span-2"><dt class="text-xs text-slate-500">{{ 'Cancelled by' | t }}</dt>
                            <dd>{{ (item.cancelledBy === 'business' ? 'The business' : 'The customer') | t }}@if (item.cancelReason) { · {{ item.cancelReason }} }</dd></div>
                        }
                        <div class="sm:col-span-2 text-xs text-slate-500">
                          {{ (item.source === 'online' ? 'Booked online' : 'Booked by staff') | t }}@if (item.createdAt) { · {{ dayLabel(item.createdAt) }} }
                          @if (item.rescheduleCount) { · {{ 'Moved {0} times by the customer' | t: [item.rescheduleCount] }} }
                        </div>
                      </dl>

                      <div class="mt-3 flex flex-wrap gap-2">
                        @switch (item.status) {
                          @case ('pending') {
                            <button mat-flat-button color="primary" type="button" [disabled]="busy()" (click)="act(item, 'confirm')"><mat-icon>check</mat-icon>{{ 'Confirm' | t }}</button>
                            <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(item, 'decline')"><mat-icon>close</mat-icon>{{ 'Decline' | t }}</button>
                          }
                          @case ('confirmed') {
                            @if (isPast(item.start)) {
                              <button mat-flat-button color="primary" type="button" [disabled]="busy()" (click)="act(item, 'completed')"><mat-icon>task_alt</mat-icon>{{ 'Completed' | t }}</button>
                              <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(item, 'no_show')"><mat-icon>person_off</mat-icon>{{ 'No-show' | t }}</button>
                            } @else {
                              <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(item, 'arrived')"><mat-icon>how_to_reg</mat-icon>{{ (item.arrivedAt ? 'Not arrived' : 'Arrived') | t }}</button>
                            }
                            <button mat-stroked-button color="warn" type="button" [disabled]="busy()" (click)="act(item, 'cancel')"><mat-icon>event_busy</mat-icon>{{ 'Cancel booking' | t }}</button>
                          }
                          @case ('completed') {
                            <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(item, 'undo')"><mat-icon>undo</mat-icon>{{ 'Undo' | t }}</button>
                          }
                          @case ('no_show') {
                            <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(item, 'undo')"><mat-icon>undo</mat-icon>{{ 'Undo' | t }}</button>
                          }
                        }
                      </div>
                      @if (whatsappKinds(item); as kinds) {
                        @if (kinds.length) {
                          <div class="mt-2 flex flex-wrap items-center gap-2">
                            @for (kind of kinds; track kind) {
                              <button mat-stroked-button type="button" class="!border-[#25D366] !text-[#128C7E]" [disabled]="busy()" (click)="sendWhatsApp(item, kind)">
                                <mat-icon>{{ item.whatsappSent[kind] ? 'done_all' : 'chat' }}</mat-icon>{{ whatsappLabel[kind] | t }}
                              </button>
                            }
                            @if (item.contactBy === 'whatsapp') {
                              <span class="text-xs text-slate-500">{{ 'No emails: this customer hears from you on WhatsApp.' | t }}</span>
                            }
                          </div>
                        }
                      }
                    </div>
                  }
                </div>
              }
            </div>
          } @empty {
            <div class="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
              <mat-icon class="!h-10 !w-10 text-4xl text-slate-300" aria-hidden="true">event_available</mat-icon>
              <p class="mt-2">{{ emptyText() | t }}</p>
            </div>
          }
          @if (list.truncated) {
            <p class="mt-3 text-xs text-slate-500">{{ 'Only the first 2,000 bookings in this period are shown.' | t }}</p>
          }
        }
      </div>
    </main>
  `,
})
export class AppointmentsBookingsComponent {
  private readonly setup = inject(AppointmentSetupService);
  private readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  protected readonly organizationId = this.route.snapshot.paramMap.get('organizationId') ?? '';
  protected readonly placeLabel: Record<StaffBooking['location'], string> = { in_person: 'At the business', phone: 'By phone', video: 'Online' };

  protected readonly data = signal<BookingsList | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly messageIsError = signal(false);
  protected readonly open = signal('');

  protected readonly view = signal<View>('today');
  protected readonly search = signal('');
  protected readonly staffFilter = signal('');
  protected readonly serviceFilter = signal('');

  private readonly zone = computed(() => this.data()?.timeZone ?? 'America/New_York');
  private readonly today = computed(() => dateInZone(Date.now(), this.zone()));

  /** Search, staff and service filters (the views split what's left). */
  private readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const staffId = this.staffFilter();
    const serviceId = this.serviceFilter();
    return (this.data()?.appointments ?? []).filter((item) => {
      if (staffId && (staffId === MINE ? !this.data()?.myStaffIds.includes(item.staffId) : item.staffId !== staffId)) return false;
      if (serviceId && item.serviceId !== serviceId) return false;
      if (query && ![item.customer.name, item.customer.email, item.customer.phone].some((text) => text.toLowerCase().includes(query))) return false;
      return true;
    });
  });

  private inView(item: StaffBooking, view: View): boolean {
    const date = dateInZone(item.start, this.zone());
    const today = this.today();
    switch (view) {
      case 'requests': return item.status === 'pending';
      case 'today': return date === today && item.status !== 'cancelled' && item.status !== 'pending';
      case 'upcoming': return date > today && item.status === 'confirmed';
      case 'past': return date < today && item.status !== 'cancelled' && item.status !== 'pending';
      case 'cancelled': return item.status === 'cancelled';
    }
  }

  protected readonly views = computed(() => {
    const items = this.filtered();
    const count = (view: View) => items.filter((item) => this.inView(item, view)).length;
    return ([
      { key: 'requests', label: 'Requests' },
      { key: 'today', label: 'Today' },
      { key: 'upcoming', label: 'Upcoming' },
      { key: 'past', label: 'Past 30 days' },
      { key: 'cancelled', label: 'Cancelled' },
    ] as const).map((option) => ({ ...option, count: count(option.key) }));
  });

  /** The chosen view, grouped by day (past and cancelled: newest first). */
  protected readonly days = computed(() => {
    const view = this.view();
    const language = this.i18n.language();
    const inOrder = (wanted: View, direction = 1) => this.filtered().filter((item) => this.inView(item, wanted)).sort((a, b) => direction * (a.start - b.start));
    const items = inOrder(view, view === 'past' || view === 'cancelled' ? -1 : 1);
    const next = view === 'today' ? inOrder('upcoming').slice(0, NEXT_SHOWN) : [];
    const groups: { date: string; label: string; items: StaffBooking[]; next: boolean }[] = [];
    for (const item of [...items, ...next]) {
      const date = dateInZone(item.start, this.zone());
      let group = groups[groups.length - 1];
      if (!group || group.date !== date) {
        group = { date, label: date === this.today() ? `${this.i18n.t('Today')} · ${longDate(date, language)}` : longDate(date, language), items: [], next: item === next[0] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  });

  protected readonly emptyText = computed(() => {
    switch (this.view()) {
      case 'requests': return 'No requests waiting.';
      case 'today': return 'No bookings today.';
      case 'upcoming': return 'No upcoming bookings.';
      case 'past': return 'No bookings in the past 30 days.';
      default: return 'No cancelled bookings.';
    }
  });

  constructor() {
    void this.load(true);
    // From the bell or the small notice: ?open=<booking>, also while this page is open.
    this.route.queryParamMap.pipe(skip(1), takeUntilDestroyed()).subscribe(() => void this.load().then(() => this.openAsked()));
  }

  /** Shows the booking the address asks for, in its view. */
  private openAsked(): boolean {
    const id = this.route.snapshot.queryParamMap.get('open');
    const item = id ? this.data()?.appointments.find((entry) => entry.appointmentId === id) : undefined;
    if (!item) return false;
    this.staffFilter.set('');
    this.serviceFilter.set('');
    this.search.set('');
    this.view.set((['requests', 'today', 'upcoming', 'past', 'cancelled'] as const).find((view) => this.inView(item, view)) ?? 'today');
    this.open.set(item.appointmentId);
    return true;
  }

  protected async load(first = false): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const now = Date.now();
      const list = await this.setup.bookings(this.organizationId, now - 31 * 86400000, now + 366 * 86400000);
      this.data.set(list);
      // Requests waiting come first when there are any.
      if (first && !this.openAsked() && list.appointments.some((item) => item.status === 'pending')) this.view.set('requests');
    } catch (error) {
      this.error.set(bookingErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggle(id: string): void {
    this.open.set(this.open() === id ? '' : id);
  }

  protected async act(item: StaffBooking, action: BookingAction): Promise<void> {
    let reason = '';
    if (action === 'decline' || action === 'cancel') {
      const future = item.start > Date.now();
      const prompt = future ?
        (item.contactBy === 'whatsapp' ?
          this.i18n.t('Add a message for {0} (optional). Then send it with WhatsApp cancellation:', [item.customer.name]) :
          this.i18n.t('{0} will be emailed. Add a message for them (optional):', [item.customer.name])) :
        this.i18n.t('Cancel this past booking? Reason (optional):');
      const answer = typeof window === 'undefined' ? null : window.prompt(prompt);
      if (answer === null) return;
      reason = answer.trim();
    }
    this.busy.set(true);
    this.message.set('');
    try {
      const result = await this.setup.updateBooking(this.organizationId, item.appointmentId, action, reason);
      this.data.update((list) => list && {
        ...list,
        appointments: list.appointments.map((entry) => (entry.appointmentId === item.appointmentId ? result.appointment : entry)),
      });
      const done: Record<BookingAction, string> = {
        confirm: 'Confirmed. {0} has been emailed.',
        decline: 'Declined.',
        cancel: 'Cancelled.',
        arrived: 'Updated.',
        completed: 'Marked as completed.',
        no_show: 'Marked as a no-show.',
        undo: 'Back to confirmed.',
      };
      const text = item.contactBy === 'whatsapp' && action === 'confirm' ?
        this.i18n.t('Confirmed. Send {0} the confirmation on WhatsApp.', [item.customer.name]) :
        this.i18n.t(done[action], [item.customer.name]);
      this.showMessage(result.emailed && action !== 'confirm' ? `${text} ${this.i18n.t('The customer has been emailed.')}` : text, false);
    } catch (error) {
      this.showMessage(this.i18n.t(bookingErrorMessage(error)), true);
    } finally {
      this.busy.set(false);
    }
  }

  protected readonly whatsappLabel: Record<WhatsAppKind, string> = {
    confirmation: 'WhatsApp confirmation',
    reminder: 'WhatsApp reminder',
    cancellation: 'WhatsApp cancellation',
  };

  /** The WhatsApp messages that fit this booking now (none when the business only uses email). */
  protected whatsappKinds(item: StaffBooking): WhatsAppKind[] {
    const channel = this.data()?.confirmationChannel ?? 'email';
    if (!item.customer.phone || (channel === 'email' && item.contactBy !== 'whatsapp')) return [];
    if (item.status === 'cancelled') return item.start > Date.now() ? ['cancellation'] : [];
    if (item.status === 'pending') return ['confirmation'];
    if (item.status === 'confirmed' && item.start > Date.now()) return ['confirmation', 'reminder'];
    return [];
  }

  /**
   * Opens WhatsApp with the message written (staff press Send there).
   * The window opens before the call so the browser doesn't block it.
   */
  protected async sendWhatsApp(item: StaffBooking, kind: WhatsAppKind): Promise<void> {
    const opened = typeof window === 'undefined' ? null : window.open('', '_blank');
    this.busy.set(true);
    this.message.set('');
    try {
      const result = await this.setup.whatsappMessage(this.organizationId, item.appointmentId, kind);
      if (opened) {
        opened.opener = null;
        opened.location.href = result.url;
      } else if (typeof window !== 'undefined') {
        window.location.href = result.url;
      }
      this.data.update((list) => list && {
        ...list,
        appointments: list.appointments.map((entry) => entry.appointmentId === item.appointmentId ?
          { ...entry, whatsappSent: { ...entry.whatsappSent, [kind]: Date.now() } } : entry),
      });
      this.showMessage(this.i18n.t('WhatsApp opened with the message for {0}. Press Send there.', [item.customer.name]), false);
    } catch (error) {
      opened?.close();
      this.showMessage(this.i18n.t(bookingErrorMessage(error)), true);
    } finally {
      this.busy.set(false);
    }
  }

  protected time(moment: number): string {
    return timeOf(moment, this.zone(), this.i18n.language());
  }

  protected dayLabel(moment: number): string {
    return longDate(dateInZone(moment, this.zone()), this.i18n.language());
  }

  protected isPast(moment: number): boolean {
    return moment <= Date.now();
  }

  protected statusLabel(status: string): string {
    switch (status) {
      case 'pending': return 'Request';
      case 'confirmed': return 'Confirmed';
      case 'cancelled': return 'Cancelled';
      case 'completed': return 'Completed';
      case 'no_show': return 'No-show';
      default: return status;
    }
  }

  protected statusClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-amber-100 text-amber-800';
      case 'confirmed': return 'bg-teal-100 text-teal-800';
      case 'completed': return 'bg-slate-200 text-slate-700';
      case 'no_show': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-500';
    }
  }

  private showMessage(text: string, isError: boolean): void {
    this.message.set(text);
    this.messageIsError.set(isError);
  }
}
