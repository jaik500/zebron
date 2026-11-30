import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { TimeRange, WEEKDAYS, WEEKDAY_NAMES, Weekday, WeeklyHours } from './appointment-setup.service';

/**
 * Appointments: opening or working hours for each weekday, with one or
 * more time ranges per day (for example 9:00–12:00 and 13:00–17:00).
 */
@Component({
  selector: 'zb-weekly-hours-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatSlideToggleModule, TranslatePipe],
  template: `
    <div class="divide-y divide-gray-100 rounded-lg border border-gray-200">
      @for (day of weekdays; track day) {
        <div class="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-start">
          <mat-slide-toggle class="w-36 shrink-0 pt-1" [checked]="isOpen(day)" (change)="toggle(day, $event.checked)">
            <span class="text-sm font-medium">{{ names[day] | t }}</span>
          </mat-slide-toggle>
          <div class="flex min-w-0 flex-1 flex-col gap-1.5">
            @if (isOpen(day)) {
              @for (range of hours()[day]; track $index; let index = $index) {
                <div class="flex flex-wrap items-center gap-2">
                  <input type="time" step="300" class="rounded-md border border-gray-300 px-2 py-1 text-sm"
                    [ngModel]="range.start" (ngModelChange)="update(day, index, 'start', $event)" [attr.aria-label]="'Start time' | t" />
                  <span class="text-sm text-gray-500">–</span>
                  <input type="time" step="300" class="rounded-md border border-gray-300 px-2 py-1 text-sm"
                    [ngModel]="range.end" (ngModelChange)="update(day, index, 'end', $event)" [attr.aria-label]="'End time' | t" />
                  @if (range.end <= range.start) {
                    <span class="text-xs text-red-700">{{ 'Ends before it starts' | t }}</span>
                  }
                  <button mat-icon-button type="button" (click)="remove(day, index)" [attr.aria-label]="'Remove' | t">
                    <mat-icon>close</mat-icon>
                  </button>
                  @if ($last) {
                    <button mat-button type="button" class="!min-w-0" (click)="add(day)">
                      <mat-icon>add</mat-icon>{{ 'Add a break' | t }}
                    </button>
                  }
                </div>
              }
            } @else {
              <span class="pt-1.5 text-sm text-gray-500">{{ 'Closed this day' | t }}</span>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class WeeklyHoursEditorComponent {
  protected readonly weekdays = WEEKDAYS;
  protected readonly names = WEEKDAY_NAMES;

  readonly hours = model.required<WeeklyHours>();

  protected isOpen(day: Weekday): boolean {
    return !!this.hours()[day]?.length;
  }

  protected toggle(day: Weekday, open: boolean): void {
    this.set(day, open ? [{ start: '09:00', end: '17:00' }] : []);
  }

  protected update(day: Weekday, index: number, field: keyof TimeRange, value: string): void {
    const ranges = [...(this.hours()[day] ?? [])];
    ranges[index] = { ...ranges[index], [field]: value };
    this.set(day, ranges);
  }

  /** A second range after the last one (the gap between them is the break). */
  protected add(day: Weekday): void {
    const ranges = [...(this.hours()[day] ?? [])];
    const last = ranges[ranges.length - 1];
    const [hour, minute] = (last?.end ?? '12:00').split(':').map(Number);
    const start = `${String(Math.min(23, hour + 1)).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const end = `${String(Math.min(23, hour + 4)).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    if (ranges.length === 1 && last.start < '12:00' && last.end > '13:00') {
      // Split the day instead: morning and afternoon.
      ranges[ranges.length - 1] = { start: last.start, end: '12:00' };
      ranges.push({ start: '13:00', end: last.end });
    } else {
      ranges.push({ start, end: end > start ? end : '23:59' });
    }
    this.set(day, ranges);
  }

  protected remove(day: Weekday, index: number): void {
    this.set(day, (this.hours()[day] ?? []).filter((_, position) => position !== index));
  }

  private set(day: Weekday, ranges: TimeRange[]): void {
    const next: WeeklyHours = { ...this.hours() };
    if (ranges.length) next[day] = ranges;
    else delete next[day];
    this.hours.set(next);
  }
}
