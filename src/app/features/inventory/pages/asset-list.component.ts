import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { CLASS_ICONS, Ci, STATUSES, STATUS_CLASSES, STATUS_LABELS, shownStatus } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { MAX_LABELS } from '../labels/label-drawing';

/** The register: filters, search by the beginning of a word, 50 at a time; select items to print their tags. */
@Component({
  selector: 'app-asset-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <input type="search" [ngModel]="search()" (ngModelChange)="typed($event)" [placeholder]="'Search by name, tag or serial number' | t" [attr.aria-label]="'Search by name, tag or serial number' | t"
        class="h-10 min-w-0 grow basis-full sm:basis-56 rounded-full border border-slate-300 bg-white px-4 text-sm" data-testid="asset-search" />
      @if (inventory.isManager()) {
        <a class="btn" [routerLink]="[base(), 'import']"><mat-icon>upload_file</mat-icon>{{ 'Import' | t }}</a>
        <button type="button" class="btn btn-main" (click)="add()" data-testid="asset-add"><mat-icon>add</mat-icon>{{ 'Add item' | t }}</button>
      }
    </div>
    <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
      <select class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="typeId()" (ngModelChange)="typeId.set($event); setStatusFor(); reload()" [attr.aria-label]="'Type' | t">
        <option value="">{{ 'All types' | t }}</option>
        @for (type of inventory.types(); track type.id) {
          <option [value]="type.id">{{ inventory.label(type.name) }}</option>
        }
      </select>
      <select class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="status()" (ngModelChange)="status.set($event); reload()" [attr.aria-label]="'Status' | t">
        <option value="">{{ 'All statuses' | t }}</option>
        @for (item of statuses(); track item) {
          <option [value]="item">{{ statusLabels[item] | t }}</option>
        }
      </select>
      <select class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="storeId()" (ngModelChange)="storeId.set($event); reload()" [attr.aria-label]="'Location' | t">
        <option value="">{{ 'All locations' | t }}</option>
        @for (item of inventory.locations(); track item.id) {
          <option [value]="item.id">{{ item.name }}</option>
        }
      </select>
    </div>
    @if (!inventory.isManager()) {
      <p class="hint mt-2">{{ 'Items assigned to a person are shown to managers only.' | t }}</p>
    }

    @if (selected().size) {
      <div class="sticky top-16 z-10 mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-brand-line bg-brand-soft px-3 py-2 text-sm">
        <span class="flex-1 font-semibold">{{ '{count} selected' | t: { count: selected().size } }}</span>
        <button type="button" class="btn btn-small" (click)="selected.set(empty)">{{ 'Clear' | t }}</button>
        <button type="button" class="btn btn-small btn-main" (click)="print()" data-testid="asset-print"><mat-icon>qr_code_2</mat-icon>{{ 'Print tags' | t }}</button>
      </div>
    }

    @if (error()) {
      <p class="error mt-4" role="alert">{{ error() }}</p>
    } @else if (loading() && !items().length) {
      <div class="mt-4 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (!items().length) {
      <div class="card mt-4 border-dashed p-8 text-center text-sm text-slate-600">
        @if (filtered()) {
          <p class="m-0">{{ 'Nothing matches.' | t }}</p>
        } @else {
          <p class="m-0 font-semibold text-navy">{{ 'No items yet' | t }}</p>
          <p class="m-0 mt-1">{{ 'Add equipment, licences, services or contracts one by one, or import a spreadsheet.' | t }}</p>
        }
      </div>
    } @else {
      <ul class="card m-0 mt-4 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="asset-list">
        @for (ci of items(); track ci.id) {
          <li class="flex items-center gap-3 px-3 py-2.5 hover:bg-brand-faint sm:px-4">
            @if (ci.tag) {
              <input type="checkbox" class="h-5 w-5 shrink-0" [checked]="selected().has(ci.id)" (change)="toggle(ci)" [attr.aria-label]="'Select {name}' | t: { name: ci.name + ' ' + ci.tag }" />
            } @else {
              <span class="w-5 shrink-0"></span>
            }
            <mat-icon aria-hidden="true" class="shrink-0 text-slate-500">{{ icons[ci.class] }}</mat-icon>
            <a [routerLink]="[base(), 'item', ci.id]" class="min-w-0 flex-1 text-sm">
              <span class="block truncate font-semibold text-navy">{{ ci.name }}</span>
              <span class="block truncate text-xs text-slate-500">
                {{ ci.tag || inventory.label(ci.typeName) }}@if (ci.serial) { · {{ ci.serial }} }@if (ci.storeName) { · {{ ci.storeName }} }@if (ci.assignee) { · {{ ci.assignee.name }} }
              </span>
            </a>
            <span class="pill shrink-0" [class]="statusClasses[status_(ci)]">{{ statusLabels[status_(ci)] | t }}</span>
          </li>
        }
      </ul>
      @if (more()) {
        <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)" [disabled]="loading()">{{ (loading() ? 'Loading…' : 'Show more') | t }}</button></div>
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class AssetListComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly icons = CLASS_ICONS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly status_ = shownStatus;
  protected readonly empty: ReadonlyMap<string, Ci> = new Map();

  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly search = signal('');
  protected readonly typeId = signal('');
  protected readonly status = signal('');
  protected readonly storeId = signal('');
  protected readonly items = signal<Ci[]>([]);
  protected readonly selected = signal<ReadonlyMap<string, Ci>>(this.empty);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  private readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly more = computed(() => this.last() !== null);
  protected readonly filtered = computed(() => Boolean(this.search().trim() || this.typeId() || this.status() || this.storeId()));
  protected readonly statuses = computed(() => {
    const ciClass = this.inventory.typeOf(this.typeId())?.class;
    return ciClass ? STATUSES[ciClass] : [...new Set(Object.values(STATUSES).flat())];
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  private request = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    void this.load();
    this.inventory.loadLists().catch((error) => this.error.set(this.inventory.explain(error)));
  }

  protected typed(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    // One query when the person stops typing, not one per letter.
    this.timer = setTimeout(() => this.reload(), 450);
  }

  protected setStatusFor(): void {
    if (this.status() && !this.statuses().includes(this.status())) this.status.set('');
  }

  protected reload(): void {
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    try {
      const page = await this.inventory.list({ search: this.search(), typeId: this.typeId(), status: this.status(), storeId: this.storeId() }, next ? this.last() : null);
      if (request !== this.request) return;
      this.items.update((items) => (next ? [...items, ...page.items] : page.items));
      this.last.set(page.last);
    } catch (error) {
      if (request === this.request) this.error.set(this.inventory.explain(error));
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  protected toggle(ci: Ci): void {
    this.selected.update((selected) => {
      const next = new Map(selected);
      if (!next.delete(ci.id)) next.set(ci.id, ci);
      return next;
    });
  }

  protected async print(): Promise<void> {
    const items = [...this.selected().values()];
    if (items.length > MAX_LABELS) {
      this.toast.error(this.inventory.message('ZINV-TAG-005', 'At most {max} labels at a time.', { max: MAX_LABELS }));
      return;
    }
    if (await this.dialogs.print(items, 'new')) this.selected.set(this.empty);
  }

  protected async add(): Promise<void> {
    const added = await this.dialogs.item();
    if (!added?.length) return;
    if (added.length === 1) {
      this.toast.success(added[0].tag ? this.i18n.t('Added with the tag {tag}.', { tag: added[0].tag }) : this.i18n.t('Added.'));
      void this.router.navigate([this.base(), 'item', added[0].ciId]);
      return;
    }
    this.toast.success(this.i18n.t('{count} items added.', { count: added.length }));
    await this.load();
    // Ready to print the tags of the delivery.
    const ids = new Set(added.map((item) => item.ciId));
    this.selected.set(new Map(this.items().filter((item) => ids.has(item.id)).map((item) => [item.id, item])));
  }
}
