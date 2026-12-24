import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { countStorage } from './count-storage';
import { COUNT_LABELS, COUNT_TYPE_LABELS, CountType, PILLS, StockCount } from './stock-model';
import { StockService } from './stock.service';

/** Counts: the open ones to go on with, the ones to check, and starting a new one. */
@Component({
  selector: 'app-counts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (error()) { <p class="card error mb-3 p-4" role="alert">{{ error() }}</p> }
    @if (adding()) {
      <form class="card mb-3 grid grid-cols-2 gap-3 p-3" (ngSubmit)="create()" data-testid="count-form">
        <h2 class="col-span-2 m-0 text-base font-semibold text-navy">{{ 'New count' | t }}</h2>
        <label class="field">{{ 'Location' | t }}
          <select name="place" [ngModel]="storeId()" (ngModelChange)="setPlace($event)" data-testid="count-place">
            @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select>
        </label>
        <label class="field">{{ 'What to count' | t }}
          <select name="type" [ngModel]="type()" (ngModelChange)="type.set($event)" data-testid="count-type">
            @for (item of types; track item) { <option [value]="item">{{ typeLabels[item] | t }}</option> }
          </select>
        </label>
        @if (type() === 'cycle') {
          <label class="field col-span-2">{{ 'Category' | t }}
            <select name="category" [(ngModel)]="category" required>
              <option value="">{{ 'Choose…' | t }}</option>
              @for (item of categories(); track item) { <option [value]="item">{{ item }}</option> }
            </select>
            @if (!categories().length) { <span class="hint">{{ 'No categories yet. Give the items a category first, or count all stock.' | t }}</span> }
          </label>
        }
        @if (type() !== 'verify') {
          <label class="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="blind" [(ngModel)]="blind" />{{ 'Hide the expected quantity from the people counting' | t }}</label>
        } @else {
          <p class="hint col-span-2 m-0">{{ 'Scan the tag of every item you see at the location. The result shows what is missing and what belongs elsewhere.' | t }}</p>
        }
        <label class="field col-span-2">{{ 'Note (optional)' | t }}<input name="note" maxlength="300" [(ngModel)]="note" /></label>
        <div class="col-span-2 flex justify-end gap-2">
          <button type="button" class="btn" (click)="adding.set(false)">{{ 'Cancel' | t }}</button>
          <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="count-create">{{ (busy() ? 'Saving…' : 'Start counting') | t }}</button>
        </div>
      </form>
    }
    @if (list() === null) {
      <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <ul class="card m-0 list-none divide-y divide-slate-100 overflow-hidden p-0 text-sm" data-testid="counts">
        @for (item of list(); track item.id) {
          <li><a [routerLink]="[base(), 'counts', item.id]" class="flex items-start gap-2 px-3 py-2.5 hover:bg-brand-faint">
            <span class="min-w-0 flex-1"><strong class="text-navy">{{ item.number }}</strong> · {{ item.storeName }}
              <span class="block text-xs text-slate-500">{{ typeLabels[item.type] | t }}@if (item.category) { ({{ item.category }}) } · {{ item.createdAt | date: 'short' }} · {{ item.createdByName }}@if (waiting()[item.id]) { · <strong class="text-amber-700">{{ 'not all sent from this phone' | t }}</strong> }</span>
            </span>
            <span class="pill" [class]="pills[item.status]">{{ labels[item.status] | t }}</span>
          </a></li>
        } @empty {
          <li class="p-8 text-center text-slate-600">{{ (inventory.isManager() ? 'No counts yet. Choose “New count” in the menu.' : 'No counts yet. A manager starts them.') | t }}</li>
        }
      </ul>
      @if (last()) { <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)">{{ 'Show more' | t }}</button></div> }
    }
  `,
  styles: [FIELD_STYLES],
})
export class CountsComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly router = inject(Router);

  protected readonly labels = COUNT_LABELS;
  protected readonly typeLabels = COUNT_TYPE_LABELS;
  protected readonly pills = PILLS;
  protected readonly types: CountType[] = ['full', 'cycle', 'verify'];
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly list = signal<StockCount[] | null>(null);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly waiting = signal<Record<string, boolean>>({});
  protected readonly adding = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly storeId = signal('');
  protected readonly type = signal<CountType>('full');
  protected readonly categories = signal<string[]>([]);
  protected category = '';
  protected blind = true;
  protected note = '';
  private request = requestId();

  constructor() {
    inject(InventoryBar).use({ items: this.inventory.isManager() ? [{ label: 'New count', icon: 'add', run: () => void this.add(), id: 'count-new' }] : [] });
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    const saved = await countStorage.list(firebaseAuth.currentUser?.uid ?? '', this.inventory.organizationId()).catch(() => []);
    this.waiting.set(Object.fromEntries(saved.map((record) => [record.count.id, record.draft.unsent.length > 0])));
    try {
      if (this.inventory.offline() || !navigator.onLine) {
        // Without a connection: the counts this phone has opened.
        this.list.set(saved.map((record) => record.count).filter((count) => ['open', 'recount'].includes(count.status)));
        return;
      }
      const page = await this.stock.counts(next ? this.last() : null);
      this.list.update((list) => (next ? [...(list ?? []), ...page.items] : page.items));
      this.last.set(page.last);
    } catch (error) {
      this.list.set(saved.map((record) => record.count));
      this.error.set(this.inventory.explain(error));
    }
  }

  private async add(): Promise<void> {
    this.adding.set(true);
    try {
      await this.inventory.loadLists();
      const places = this.inventory.locations();
      const saved = localStorage.getItem('zb-inventory-place');
      this.setPlace((places.find((item) => item.id === saved) ?? places[0])?.id ?? '');
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected setPlace(storeId: string): void {
    this.storeId.set(storeId);
    this.category = '';
    this.stock.summaries().then(
      (list) => storeId === this.storeId() && this.categories.set(list.find((item) => item.storeId === storeId)?.categories ?? []),
      () => undefined,
    );
  }

  protected async create(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const { countId } = await this.inventory.call<{ countId: string }>('createCount', { requestId: this.request, type: this.type(), storeId: this.storeId(), category: this.category, blind: this.blind, note: this.note });
      this.request = requestId();
      await this.router.navigate([this.base(), 'counts', countId]);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
