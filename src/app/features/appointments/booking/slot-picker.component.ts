import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BookingService, BookingSlot, ManageKey, bookingErrorMessage } from './booking.service';
import { addDays, dateInZone, dayParts, hourInZone, longDate, timeOf } from './booking-time';

const DAYS_SHOWN = 7;

/**
 * Appointments: choose a day, then a free time (booking page and the
 * guest's "change time"). Times are in the business's time zone.
 */
@Component({
  selector: 'zb-slot-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <div class="flex items-center gap-1">
      <button mat-icon-button type="button" [disabled]="!canGoBack()" (click)="shift(-DAYS_SHOWN)" [attr.aria-label]="'Earlier days' | t">
        <mat-icon>chevron_left</mat-icon>
      </button>
      <div class="grid flex-1 grid-cols-7 gap-1" role="listbox" [attr.aria-label]="'Day' | t">
        @for (day of days(); track day.date) {
          <button
            type="button"
            role="option"
            [attr.aria-selected]="day.date === date()"
            [disabled]="day.disabled"
            (click)="chooseDate(day.date)"
            class="flex flex-col items-center rounded-lg border px-0.5 py-1.5 text-center transition disabled:opacity-35"
            [class]="day.date === date() ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600'"
          >
            <span class="text-[11px] uppercase leading-tight">{{ day.weekday }}</span>
            <span class="text-lg font-semibold leading-tight">{{ day.day }}</span>
            <span class="text-[11px] leading-tight">{{ day.month }}</span>
          </button>
        }
      </div>
      <button mat-icon-button type="button" [disabled]="!canGoForward()" (click)="shift(DAYS_SHOWN)" [attr.aria-label]="'Later days' | t">
        <mat-icon>chevron_right</mat-icon>
      </button>
    </div>

    <p class="mb-2 mt-4 text-sm font-medium text-slate-700">{{ dateLabel() }}</p>

    @if (loading()) {
      <div class="flex justify-center py-8"><mat-spinner diameter="32" /></div>
    } @else if (error()) {
      <p class="rounded-lg bg-red-50 p-3 text-sm text-red-800">{{ error() | t }}</p>
    } @else if (!slots().length) {
      <div class="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-600">
        <p>{{ 'No free times on this day.' | t }}</p>
        @if (canGoToNextDay()) {
          <button mat-stroked-button type="button" class="mt-3" (click)="chooseDate(nextDay())">{{ 'Try the next day' | t }}</button>
        }
      </div>
    } @else {
      @for (group of groups(); track group.label) {
        <p class="mb-1.5 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ group.label | t }}</p>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
          @for (slot of group.slots; track slot.start) {
            <button
              type="button"
              (click)="selected.set(slot.start)"
              [attr.aria-pressed]="selected() === slot.start"
              class="rounded-lg border px-2 py-2 text-sm font-medium transition"
              [class]="selected() === slot.start ? 'border-teal-700 bg-teal-700 text-white' : 'border-teal-200 bg-white text-teal-800 hover:border-teal-600 hover:bg-teal-50'"
            >
              {{ timeLabel(slot.start) }}
            </button>
          }
        </div>
      }
    }
  `,
})
export class SlotPickerComponent {
  protected readonly DAYS_SHOWN = DAYS_SHOWN;
  private readonly booking = inject(BookingService);
  private readonly i18n = inject(I18nService);

  readonly slug = input.required<string>();
  readonly serviceId = input.required<string>();
  readonly staffId = input<string>('any');
  readonly timeZone = input.required<string>();
  readonly maxAdvanceDays = input<number>(60);
  readonly manage = input<ManageKey | undefined>(undefined);
  /** The chosen start time. */
  readonly selected = model<number | null>(null);
  /** The chosen day ("YYYY-MM-DD", business time zone). */
  readonly date = model<string>('');

  protected readonly firstShown = signal('');
  protected readonly slots = signal<BookingSlot[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  private request = 0;

  protected readonly today = computed(() => dateInZone(Date.now(), this.timeZone()));
  protected readonly lastDay = computed(() => addDays(this.today(), this.maxAdvanceDays()));

  protected readonly days = computed(() => {
    const language = this.i18n.language();
    const first = this.firstShown() || this.today();
    return Array.from({ length: DAYS_SHOWN }, (_, index) => {
      const date = addDays(first, index);
      return { date, ...dayParts(date, language), disabled: date < this.today() || date > this.lastDay() };
    });
  });

  protected readonly canGoBack = computed(() => (this.firstShown() || this.today()) > this.today());
  protected readonly canGoForward = computed(() => addDays(this.firstShown() || this.today(), DAYS_SHOWN) <= this.lastDay());
  protected readonly nextDay = computed(() => addDays(this.date(), 1));
  protected readonly canGoToNextDay = computed(() => this.nextDay() <= this.lastDay());
  protected readonly dateLabel = computed(() => (this.date() ? longDate(this.date(), this.i18n.language()) : ''));

  protected readonly groups = computed(() => {
    const zone = this.timeZone();
    const groups = [
      { label: 'Morning', slots: [] as BookingSlot[] },
      { label: 'Afternoon', slots: [] as BookingSlot[] },
      { label: 'Evening', slots: [] as BookingSlot[] },
    ];
    for (const slot of this.slots()) {
      const hour = hourInZone(slot.start, zone);
      groups[hour < 12 ? 0 : hour < 17 ? 1 : 2].slots.push(slot);
    }
    return groups.filter((group) => group.slots.length);
  });

  constructor() {
    // Start on the chosen day, or today.
    effect(() => {
      const today = this.today();
      untracked(() => {
        if (!this.date()) this.date.set(today);
        if (!this.firstShown()) this.firstShown.set(this.date() < today ? today : this.date());
      });
    });
    // Load the free times whenever the service, person or day changes.
    effect(() => {
      const date = this.date();
      const slug = this.slug();
      const serviceId = this.serviceId();
      const staffId = this.staffId();
      const manage = this.manage();
      if (!date || !serviceId) return;
      untracked(() => void this.load(slug, serviceId, staffId, date, manage));
    });
  }

  protected timeLabel(start: number): string {
    return timeOf(start, this.timeZone(), this.i18n.language());
  }

  protected chooseDate(date: string): void {
    this.date.set(date);
    const first = this.firstShown() || this.today();
    if (date < first || date >= addDays(first, DAYS_SHOWN)) this.firstShown.set(date);
  }

  protected shift(days: number): void {
    const first = addDays(this.firstShown() || this.today(), days);
    const start = first < this.today() ? this.today() : first;
    this.firstShown.set(start);
    this.date.set(start);
  }

  private async load(slug: string, serviceId: string, staffId: string, date: string, manage: ManageKey | undefined): Promise<void> {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.selected.set(null);
    try {
      const result = await this.booking.availability(slug, serviceId, staffId, date, manage);
      if (request === this.request) this.slots.set(result.slots);
    } catch (error) {
      if (request === this.request) {
        this.slots.set([]);
        this.error.set(bookingErrorMessage(error));
      }
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }
}
