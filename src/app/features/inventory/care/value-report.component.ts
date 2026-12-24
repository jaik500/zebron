import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { STATUS_LABELS, money, todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PageNoteComponent } from '../page-note.component';
import { ValueRow, groupValues, valueCsv } from './value-model';

/** Book value of the equipment in use (design 6.4): worked out when it is opened, never stored. */
@Component({
  selector: 'app-value-report',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, PageNoteComponent, RouterLink, TranslatePipe],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <app-page-note noteId="value-note" heading="Book value of equipment" note="Management estimate, not tax depreciation: the cost goes down by the same amount every month over the useful life. Items out of use, disposed of or lost are not counted." />

      <div class="mt-3 flex flex-wrap items-end gap-3">
        <label class="field">{{ 'Value on' | t }}<input name="date" type="date" [ngModel]="date()" (ngModelChange)="date.set($event)" data-testid="value-date" /></label>
        <label class="field">{{ 'Group by' | t }}
          <select name="by" [ngModel]="by()" (ngModelChange)="by.set($event)" data-testid="value-by"><option value="type">{{ 'Item type' | t }}</option><option value="store">{{ 'Location' | t }}</option></select>
        </label>
        <!-- Together, so the download stays beside Show on a narrow phone -->
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-main" [disabled]="busy() || !date()" (click)="load()" data-testid="value-show">{{ (busy() ? 'Working it out…' : 'Show') | t }}</button>
          @if (rows()?.length) { <button type="button" class="btn" (click)="download()" [attr.aria-label]="'Download (CSV)' | t" [title]="'Download (CSV)' | t" data-testid="value-csv"><mat-icon aria-hidden="true">download</mat-icon></button> }
        </div>
      </div>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }

      @if (rows(); as list) {
        @for (total of report(); track total.currency) {
          <section class="card mt-4 p-4" [attr.data-testid]="'value-' + total.currency">
            <dl class="m-0 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div><dt class="text-xs text-slate-500">{{ 'Items counted' | t }}</dt><dd class="m-0 text-lg font-semibold text-navy">{{ total.count }}</dd></div>
              <div><dt class="text-xs text-slate-500">{{ 'What they cost' | t }}</dt><dd class="m-0 text-lg font-semibold text-navy">{{ price(total.cost, total.currency) }}</dd></div>
              <div><dt class="text-xs text-slate-500">{{ 'Book value' | t }}</dt><dd class="m-0 text-lg font-semibold text-navy" data-testid="value-total">{{ price(total.value, total.currency) }}</dd></div>
            </dl>
            <div class="mt-3 overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="text-xs text-slate-500"><tr>
                  <th class="py-1.5 pr-3 font-semibold">{{ (by() === 'type' ? 'Item type' : 'Location') | t }}</th><th class="px-2 text-right font-semibold">{{ 'Items' | t }}</th>
                  <th class="hidden px-2 text-right font-semibold sm:table-cell">{{ 'Cost' | t }}</th><th class="pl-2 text-right font-semibold">{{ 'Book value' | t }}</th>
                </tr></thead>
                <tbody class="divide-y divide-slate-100">
                  @for (group of total.groups; track group.id) {
                    <tr><td class="py-2 pr-3 font-semibold break-words">{{ group.name }}</td><td class="px-2 text-right tabular-nums">{{ group.count }}</td><td class="hidden px-2 text-right tabular-nums sm:table-cell">{{ price(group.cost, total.currency) }}</td><td class="pl-2 text-right tabular-nums">{{ price(group.value, total.currency) }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        } @empty {
          <p class="card m-0 mt-4 border-dashed p-8 text-center text-sm text-slate-600">{{ 'No equipment has a cost, a purchase date and a useful life yet.' | t }}</p>
        }
        @if (missing().length) {
          <section class="card mt-4 p-4" data-testid="value-missing">
            <h3 class="m-0 text-sm font-semibold text-navy">{{ '{count} items are not counted: write their cost, purchase date and useful life.' | t: { count: missing().length } }}</h3>
            <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
              @for (row of missing().slice(0, 20); track row.id) { <li class="py-1.5"><a class="font-semibold text-brand hover:underline" [routerLink]="[base(), 'item', row.id]">{{ row.name }}</a>&ngsp;<span class="text-xs text-slate-500">{{ row.tag }}</span></li> }
            </ul>
            @if (missing().length > 20) { <p class="hint mt-2">{{ 'The download lists them all.' | t }}</p> }
          </section>
        }
        @if (more()) { <p class="hint mt-3">{{ 'Only the first {count} items are in this report.' | t: { count: list.length } }}</p> }
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class ValueReportComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly i18n = inject(I18nService);
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly date = signal(todayText());
  protected readonly by = signal<'type' | 'store'>('type');
  protected readonly rows = signal<ValueRow[] | null>(null);
  private readonly shownDate = signal('');
  protected readonly more = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  private nameOf(row: ValueRow, by: 'type' | 'store'): string {
    if (by === 'type') return this.inventory.label(this.inventory.typeOf(row.typeId)?.name) || '—';
    return this.inventory.locations().find((item) => item.id === row.storeId)?.name ?? '—';
  }

  protected readonly report = computed(() => groupValues(this.rows() ?? [], (row) => ({ id: this.by() === 'type' ? row.typeId : row.storeId, name: this.nameOf(row, this.by()) })));
  protected readonly missing = computed(() => (this.rows() ?? []).filter((row) => row.value === null));

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  protected price(amount: number, currency: string): string {
    return money(amount, currency, this.i18n.language());
  }

  protected async load(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const [result] = await Promise.all([this.inventory.call<{ date: string; rows: ValueRow[]; more: boolean }>('valueReport', { date: this.date() }), this.inventory.loadLists()]);
      this.rows.set(result.rows);
      this.shownDate.set(result.date);
      this.more.set(result.more);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected download(): void {
    const t = (text: string) => this.i18n.t(text);
    const head = ['Name', 'Tag', 'Item type', 'Location', 'Status', 'Bought on', 'Currency', 'Cost', 'Book value'].map(t);
    const lines = (this.rows() ?? []).map((row) => [row.name, row.tag, this.nameOf(row, 'type'), this.nameOf(row, 'store'), t(STATUS_LABELS[row.status] ?? row.status), row.purchasedAt, row.currency, row.cost ?? '', row.value ?? '']);
    const text = valueCsv([[t('Management estimate, not tax depreciation'), this.shownDate()], head, ...lines], this.i18n.language());
    const address = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = address;
    link.download = `${this.i18n.language() === 'fr' ? 'valeur-comptable' : 'book-value'}-${this.shownDate()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  }
}
