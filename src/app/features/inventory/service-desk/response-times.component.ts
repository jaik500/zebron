import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { DeskSettings, PRIORITIES, PRIORITY_LABELS, TicketTime, lateFor, summarize } from './service-desk-model';
import { MAX_TIMES, ServiceDeskService } from './service-desk.service';
import { Work } from './work';

/** What is late now, and how much was answered and solved in time. */
@Component({
  selector: 'app-response-times',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (work.error()) { <p class="error mb-3" role="alert">{{ work.error() }}</p> }
    @if (settings(); as desk) {
      @if (!desk.on) {
        <section class="card p-5 text-sm" data-testid="times-off">
          <p class="m-0">{{ 'Response times are not measured yet. An administrator chooses the opening hours and the times, and switches them on.' | t }}</p>
          @if (inventory.isAdmin()) { <a class="btn btn-small btn-main mt-3" [routerLink]="[base(), 'rules']" [queryParams]="{ section: 'desk' }">{{ 'Choose the times' | t }}</a> }
        </section>
      }
      @if (desk.on || times().length) {
        <section class="card p-4" data-testid="times-late">
          <h2 class="m-0 text-sm font-semibold text-navy">{{ 'Late now' | t }} <span class="pill" [class]="late().length ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'">{{ late().length }}</span></h2>
          <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
            @for (item of late(); track item.id) {
              <li class="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                <a [routerLink]="['/support/tickets', item.id]" class="min-w-0 flex-1 basis-56 font-semibold break-words text-brand hover:underline">{{ item.subject }}<span class="block text-xs font-normal text-slate-500"><span translate="no">{{ item.number }}</span> · {{ priorities[item.priority] | t }}@if (item.serviceName) { · {{ item.serviceName }} }</span></a>
                <span class="text-xs text-red-700">{{ why(item) | t }} · {{ 'due {date}' | t: { date: (item.nextDue | date: 'short') || '' } }}</span>
              </li>
            } @empty { <li class="py-1 text-slate-500">{{ 'Nothing is late.' | t }}</li> }
          </ul>
        </section>
        <section class="card mt-4 p-4">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="m-0 flex-1 text-sm font-semibold text-navy">{{ 'In time' | t }}</h2>
            <select class="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" [ngModel]="days()" (ngModelChange)="show(+$event)" [attr.aria-label]="'Period' | t" data-testid="times-days">
              <option [value]="30">{{ 'Last 30 days' | t }}</option>
              <option [value]="90">{{ 'Last 90 days' | t }}</option>
            </select>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-sm" data-testid="times-table">
              <thead><tr class="border-b border-slate-200 text-xs text-slate-500"><th class="py-1.5 pr-3 font-semibold">{{ 'Priority' | t }}</th><th class="px-3 py-1.5 text-right font-semibold">{{ 'Tickets' | t }}</th><th class="px-3 py-1.5 text-right font-semibold">{{ 'Answered in time' | t }}</th><th class="py-1.5 pl-3 text-right font-semibold">{{ 'Solved in time' | t }}</th></tr></thead>
              <tbody>
                @for (row of rows(); track row.label) {
                  <tr class="border-b border-slate-100"><td class="py-2 pr-3">{{ row.label | t }}</td><td class="px-3 py-2 text-right">{{ row.tickets }}</td><td class="px-3 py-2 text-right">{{ row.answered === null ? '–' : row.answered + ' %' }}</td><td class="py-2 pl-3 text-right">{{ row.solved === null ? '–' : row.solved + ' %' }}</td></tr>
                }
              </tbody>
            </table>
          </div>
          <p class="hint mt-2">{{ 'Only opening hours count, and not the time you wait for the person who asked. Tickets passed on to Zebron Support do not count.' | t }}@if (times().length === max) { {{ 'From the last {count} tickets.' | t: { count: max } }} }</p>
        </section>
      }
    } @else if (!work.error()) {
      <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ResponseTimesComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  protected readonly work = new Work();
  protected readonly priorities = PRIORITY_LABELS;
  protected readonly why = lateFor;
  protected readonly max = MAX_TIMES;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly settings = signal<DeskSettings | null>(null);
  protected readonly late = signal<TicketTime[]>([]);
  protected readonly times = signal<TicketTime[]>([]);
  protected readonly days = signal(30);
  protected readonly rows = computed(() => {
    const now = Date.now();
    const times = this.times();
    return [
      ...PRIORITIES.map((priority) => ({ label: PRIORITY_LABELS[priority], ...summarize(times.filter((item) => item.priority === priority), now) })).filter((row) => row.tickets),
      { label: 'All', ...summarize(times, now) },
    ];
  });

  constructor() {
    void this.work.run(async () => {
      const [settings, late, times] = await Promise.all([this.desk.settings(), this.desk.late(), this.desk.times(30)]);
      this.late.set(late);
      this.times.set(times);
      this.settings.set(settings);
    });
  }

  protected show(days: number): void {
    void this.work.run(async () => {
      this.times.set(await this.desk.times(days));
      this.days.set(days);
    });
  }
}
