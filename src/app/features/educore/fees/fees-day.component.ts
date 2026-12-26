import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PAY_LABELS, Payment, dayTotals, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { FeesNavComponent } from './fees-nav.component';

/** The money of one day, to compare with the cash box: receipts given, less receipts cancelled that day. */
@Component({
  selector: 'app-educore-fees-day',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, TranslatePipe, FeesNavComponent],
  template: `
    @if (!educore.may('seeFees')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-fees-nav />
      <label class="field max-w-[12rem]">{{ 'Day' | t }}<input type="date" [ngModel]="day()" (ngModelChange)="load($event)" [max]="today" data-testid="day-date" /></label>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!error()) {
        <section class="card mt-3 p-4 sm:max-w-lg" data-testid="day-totals">
          <p class="m-0 text-sm text-slate-600">{{ 'Money of the day' | t }}</p>
          <p class="m-0 text-xl font-bold text-navy" data-testid="day-total">{{ educore.money(totals().total) }}</p>
          <ul class="lines mt-2 text-sm">
            @for (item of totals().byMethod; track item.method) { <li class="flex justify-between gap-3 py-1.5"><span>{{ labels[item.method] | t }}</span><span class="font-semibold">{{ educore.money(item.amount) }}</span></li> }
          </ul>
        </section>
        @for (part of parts(); track part.title) {
          <div class="mb-2 mt-4"><h2 class="text-navy">{{ part.title | t }} ({{ part.items.length }})</h2></div>
          <ul class="card lines overflow-hidden" [attr.data-testid]="part.id">
            @for (item of part.items; track item.id) {
              <li><a [routerLink]="[educore.base(), 'fees', 'receipt', item.id]" class="flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50 sm:px-4">
                <span class="min-w-0 flex-1"><span class="block truncate font-semibold text-navy" translate="no">{{ item.pupilName }}</span>
                  <span class="block text-xs text-slate-500"><span translate="no">{{ item.receipt }} · {{ item.className }}</span> · {{ labels[item.method] | t }}</span>
                  @if (part.id === 'day-cancelled') { <span class="block text-xs text-slate-600">{{ item.cancelReason }}</span> }</span>
                <span class="shrink-0 text-right font-semibold">{{ part.id === 'day-cancelled' ? '−' : '' }}{{ educore.money(item.amount) }}
                  @if (part.id === 'day-received' && item.cancelledOn) { <span class="block text-xs font-semibold text-red-700">{{ 'Cancelled' | t }}</span> }</span>
              </a></li>
            } @empty { <li class="p-4 text-sm text-slate-600">{{ 'No payment on this day.' | t }}</li> }
          </ul>
        }
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class FeesDayComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly labels = PAY_LABELS;
  protected readonly today = schoolDay();
  protected readonly day = signal(this.today);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  private readonly payments = signal<Payment[]>([]);
  protected readonly totals = computed(() => dayTotals(this.day(), this.payments()));
  protected readonly parts = computed(() => [
    { id: 'day-received', title: 'Receipts given', items: this.totals().received },
    ...(this.totals().cancelled.length ? [{ id: 'day-cancelled', title: 'Receipts cancelled this day', items: this.totals().cancelled }] : []),
  ]);

  constructor() {
    void this.load(this.today);
  }

  protected async load(day: string): Promise<void> {
    if (!day || !this.educore.may('seeFees')) return;
    this.day.set(day);
    this.loading.set(true);
    this.error.set('');
    try {
      const payments = await this.educore.paymentsOn(day);
      if (day === this.day()) this.payments.set(payments);
    } catch (error) {
      if (day === this.day()) this.error.set(this.educore.explain(error));
    } finally {
      if (day === this.day()) this.loading.set(false);
    }
  }
}
