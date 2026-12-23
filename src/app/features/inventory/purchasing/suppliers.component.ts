import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { Supplier, averageLead, onTimePercent } from './purchase-model';
import { PurchaseService } from './purchase.service';
import { EMPTY_SUPPLIER, SupplierFormComponent } from './supplier-form.component';

const plain = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The organization's suppliers, with how often they deliver on time. */
@Component({
  selector: 'app-suppliers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, SupplierFormComponent],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      @if (adding(); as id) {
        <app-supplier-form [supplierId]="id" [supplier]="empty()" (saved)="saved($event)" (cancelled)="adding.set('')" />
      } @else {
        <button type="button" class="btn btn-small btn-main" (click)="add()" data-testid="supplier-new"><mat-icon>add</mat-icon>{{ 'New supplier' | t }}</button>
      }
      @if (error()) {
        <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
      } @else if (list() === null) {
        <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else {
        <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="suppliers">
          @for (item of found(); track item.id) {
            <li>
              <a [routerLink]="[base(), 'suppliers', item.id]" class="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint" [class.opacity-60]="!item.active">
                <span class="min-w-0 flex-1"><strong class="block truncate text-navy">{{ item.name }}</strong><span class="block truncate text-xs text-slate-500">{{ item.contact }}@if (item.contact && item.phone) { · }{{ item.phone }}@if (!item.active) { · {{ 'Switched off' | t }} }</span></span>
                <span class="shrink-0 text-right text-xs text-slate-600">
                  @if (onTime(item.stats) !== null) { <span class="block font-semibold">{{ '{percent}% on time' | t: { percent: onTime(item.stats)! } }}</span> }
                  @if (lead(item.stats) !== null) { <span>{{ '{days} days on average' | t: { days: lead(item.stats)! } }}</span> }
                </span>
              </a>
            </li>
          } @empty {
            <li class="p-8 text-center text-sm text-slate-600">{{ (search() ? 'Nothing matches.' : 'No suppliers yet. Add the companies you buy from.') | t }}</li>
          }
        </ul>
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class SuppliersComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly router = inject(Router);

  protected readonly onTime = onTimePercent;
  protected readonly lead = averageLead;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly list = signal<Supplier[] | null>(null);
  protected readonly search = signal('');
  protected readonly found = computed(() => (this.list() ?? []).filter((item) => plain(`${item.name} ${item.contact} ${item.phone}`).includes(plain(this.search().trim()))));
  /** The ID of the supplier being added: sent twice, it is still one. */
  protected readonly adding = signal('');
  protected readonly empty = computed(() => ({ ...EMPTY_SUPPLIER, currency: this.inventory.settings()?.currency ?? 'XAF' }));
  protected readonly error = signal('');

  constructor() {
    inject(InventoryBar).use({ search: { label: 'Search suppliers', value: this.search, change: (text) => this.search.set(text) } });
    if (this.inventory.isManager()) {
      this.purchases.suppliers(true).then(
        (list) => this.list.set(list),
        (error) => this.error.set(this.inventory.explain(error)),
      );
    }
  }

  protected add(): void {
    this.adding.set(requestId());
  }
  protected saved(id: string): void {
    void this.router.navigate([this.base(), 'suppliers', id]);
  }
}
