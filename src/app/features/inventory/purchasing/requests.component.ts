import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PurchaseRequest, REQUEST_LABELS, REQUEST_PILLS, REQUEST_STATUSES, RequestStatus, requestLabel } from './purchase-model';
import { PurchaseService } from './purchase.service';

type View = 'mine' | 'waiting' | 'todo' | 'all';

/** Requests to buy and for services: a person's own, those to decide or to do, and (managers) all of them. */
@Component({
  selector: 'app-purchase-requests',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      @if (inventory.isStaff()) {
        @for (item of views(); track item.id) {
          <button type="button" class="btn btn-small" [class.btn-main]="view() === item.id" [attr.aria-pressed]="view() === item.id" (click)="show(item.id)" [attr.data-testid]="'requests-' + item.id">{{ item.label | t }}</button>
        }
      }
      <span class="flex-1"></span>
      <a class="btn btn-small" [routerLink]="[base(), 'requests', 'service']" data-testid="request-service"><mat-icon>support_agent</mat-icon>{{ 'Ask for a service' | t }}</a>
      <a class="btn btn-small btn-main" [routerLink]="[base(), 'requests', 'new']" data-testid="request-new"><mat-icon>add</mat-icon>{{ 'New request' | t }}</a>
    </div>
    @if (view() === 'all') {
      <select class="mt-3 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm sm:w-72" [ngModel]="status()" (ngModelChange)="status.set($event); reload()" [attr.aria-label]="'Status' | t">
        <option value="">{{ 'Every status' | t }}</option>
        @for (item of statuses; track item) { <option [value]="item">{{ labels[item] | t }}</option> }
      </select>
    }
    @if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    } @else if (list() === null) {
      <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="requests">
        @for (item of list(); track item.id) {
          <li>
            <a [routerLink]="[base(), 'requests', item.id]" class="flex items-start gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint">
              <span class="min-w-0 flex-1">
                <strong class="block truncate text-navy">{{ item.lines[0].name }}@if (item.lines.length > 1) { {{ '+ {count} more' | t: { count: item.lines.length - 1 } }} }</strong>
                <span class="block text-xs text-slate-500">{{ item.number || ('Draft' | t) }} · {{ item.requesterName }} · {{ (item.submittedAt ?? item.createdAt) | date: 'mediumDate' }}</span>
              </span>
              <span class="shrink-0 text-right">@if (item.total || item.type !== 'service') { <span class="block font-semibold">{{ price(item) }}</span> }<span class="pill mt-0.5" [class]="pills[item.status]">{{ label(item) | t }}</span></span>
            </a>
          </li>
        } @empty {
          <li class="p-8 text-center text-sm text-slate-600">{{ (view() === 'waiting' ? 'Nothing waits for you.' : view() === 'todo' ? 'You have no service to do.' : view() === 'mine' ? 'You have not asked for anything yet.' : 'No requests here.') | t }}</li>
        }
      </ul>
      @if (last()) { <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)">{{ 'Show more' | t }}</button></div> }
    }
  `,
  styles: [FIELD_STYLES],
})
export class PurchaseRequestsComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly i18n = inject(I18nService);

  protected readonly label = requestLabel;
  protected readonly views = computed(() =>
    (
      [
        { id: 'waiting', label: 'Waiting for me', manager: true },
        { id: 'mine', label: 'My requests', manager: false },
        { id: 'todo', label: 'For me to do', manager: false },
        { id: 'all', label: 'All requests', manager: true },
      ] as { id: View; label: string; manager: boolean }[]
    ).filter((item) => !item.manager || this.inventory.isManager()),
  );
  protected readonly statuses = REQUEST_STATUSES.filter((item) => item !== 'draft');
  protected readonly labels = REQUEST_LABELS;
  protected readonly pills = REQUEST_PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly view = signal<View>('mine');
  protected readonly status = signal<RequestStatus | ''>('');
  protected readonly list = signal<PurchaseRequest[] | null>(null);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly error = signal('');
  private asked = 0;

  constructor() {
    inject(InventoryBar).use({});
    this.view.set(this.inventory.isManager() ? 'waiting' : 'mine');
    void this.load();
  }

  protected show(view: View): void {
    this.view.set(view);
    this.reload();
  }
  protected reload(): void {
    this.list.set(null);
    this.last.set(null);
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    const asked = ++this.asked;
    this.error.set('');
    try {
      const after = next ? this.last() : null;
      const view = this.view();
      const page = view === 'waiting' || view === 'todo' ? { items: await (view === 'todo' ? this.purchases.toDo() : this.purchases.waitingForMe()), last: null } : view === 'mine' ? await this.purchases.myRequests(after) : await this.purchases.requests(this.status(), after);
      if (asked !== this.asked) return;
      // Someone's draft is nobody else's business yet.
      const items = view === 'all' ? page.items.filter((item) => item.status !== 'draft' || item.requesterUid === this.purchases.uid()) : page.items;
      this.list.update((list) => (next ? [...(list ?? []), ...items] : items));
      this.last.set(page.last);
    } catch (error) {
      if (asked === this.asked) this.error.set(this.inventory.explain(error));
    }
  }

  protected price(item: PurchaseRequest): string {
    return money(item.total, item.currency, this.i18n.language());
  }
}
