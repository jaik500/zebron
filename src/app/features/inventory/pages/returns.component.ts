import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { ReturnList } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

/** Equipment to take back from people whose employment ended (design 10.5). */
@Component({
  selector: 'app-inventory-returns',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <p class="m-0 flex-1 text-sm text-slate-600">{{ 'When you end someone’s employment, what they still have appears here.' | t }}</p>
    </div>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-4 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else if (error()) {
      <p class="error mt-4" role="alert">{{ error() }}</p>
    } @else if (lists() === null) {
      <div class="mt-4 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <div class="mt-4 grid grid-cols-1 gap-4" data-testid="returns">
        @for (list of lists(); track list.employeeId) {
          <section class="card p-4">
            <h2 class="m-0 text-base font-semibold text-navy">{{ list.employeeName }}</h2>
            <p class="m-0 text-xs text-slate-500">{{ 'Last day: {date}' | t: { date: (list.endDate | date: 'mediumDate') || '—' } }}</p>
            <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
              @for (item of list.assets; track item.ciId) {
                <li class="flex flex-wrap items-center gap-2 py-2">
                  <a [routerLink]="[base(), 'item', item.ciId]" class="min-w-0 flex-1 font-semibold text-brand hover:underline">{{ item.name }} <span class="font-normal text-slate-500">{{ item.tag }}</span></a>
                  @if (item.returnedAt) {
                    <span class="text-emerald-700">{{ (item.outcome === 'returned' ? 'Returned {date}' : 'Closed {date}') | t: { date: (item.returnedAt | date: 'mediumDate') || '' } }}</span>
                  } @else {
                    <button type="button" class="btn btn-small" (click)="take(item.ciId)"><mat-icon>assignment_return</mat-icon>{{ 'Take back' | t }}</button>
                  }
                </li>
              }
              @for (item of list.licences; track item.relId) {
                <li class="flex items-center gap-2 py-2">
                  <span class="min-w-0 flex-1">{{ 'Licence: {name}' | t: { name: item.name } }}</span>
                  @if (item.freedAt) {
                    <span class="text-emerald-700">{{ 'Seat freed' | t }}</span>
                  } @else if (!done()) {
                    <button type="button" class="btn btn-small" (click)="free(item.relId)">{{ 'Free the seat' | t }}</button>
                  }
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="card m-0 border-dashed p-8 text-center text-sm text-slate-600">{{ 'Nothing to take back.' | t }}</p>
        }
      </div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ReturnsComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly bar = inject(InventoryBar);
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly lists = signal<ReturnList[] | null>(null);
  protected readonly done = signal(false);
  protected readonly error = signal('');

  constructor() {
    if (!this.inventory.isManager()) return;
    this.bar.use({});
    this.menu();
    void this.load();
  }

  private menu(): void {
    this.bar.items.set([{ label: this.done() ? 'Show open lists' : 'Show finished lists', icon: 'history', run: () => this.toggle() }]);
  }

  private async load(): Promise<void> {
    this.error.set('');
    try {
      this.lists.set(await this.inventory.returns(this.done() ? 'done' : 'open'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected toggle(): void {
    this.done.update((done) => !done);
    this.menu();
    this.lists.set(null);
    void this.load();
  }

  protected async take(ciId: string): Promise<void> {
    try {
      const ci = await this.inventory.item(ciId);
      if (ci && (await this.dialogs.move(ci, 'return'))) await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async free(relId: string): Promise<void> {
    try {
      await this.inventory.call('unlink', { relId });
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }
}
