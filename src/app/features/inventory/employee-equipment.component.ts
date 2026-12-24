import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Ci, ReturnList, STATUS_CLASSES, STATUS_LABELS } from './inventory-model';
import { InventoryService } from './inventory.service';

/**
 * Equipment on an employee's record (design 10.5): what the person has and,
 * once employment ended, what is still to return. Shows nothing when the
 * organization does not use Assets & Inventory (one read).
 */
@Component({
  selector: 'app-employee-equipment',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (items(); as list) {
      <section class="border-t border-slate-200 p-4 dark:border-slate-700" data-testid="employee-equipment">
        <div class="flex items-center gap-2">
          <mat-icon aria-hidden="true" class="!text-brand">inventory_2</mat-icon>
          <h3 class="m-0 flex-1 text-sm font-semibold text-navy dark:text-slate-100">{{ (returns()?.status === 'open' ? 'Equipment to return' : 'Equipment') | t }}</h3>
          <a [routerLink]="[base(), returns()?.status === 'open' ? 'returns' : '']" class="text-sm font-semibold text-brand hover:underline">{{ 'Assets and inventory' | t }}</a>
        </div>
        <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
          @for (ci of list; track ci.id) {
            <li class="flex flex-wrap items-center gap-2 py-1.5">
              <a [routerLink]="[base(), 'item', ci.id]" class="min-w-0 flex-1 font-semibold text-brand hover:underline">{{ ci.name }} <span class="font-normal text-slate-500">{{ ci.tag }}</span></a>
              <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="statusClasses[ci.status]">{{ statusLabels[ci.status] | t }}</span>
            </li>
          } @empty {
            <li class="py-1 text-slate-500">{{ (returns()?.status === 'done' ? 'Nothing to take back.' : 'No equipment.') | t }}</li>
          }
          @for (line of returned(); track line.ciId) {
            <li class="flex flex-wrap items-center gap-2 py-1.5 text-slate-500">
              <span class="min-w-0 flex-1">{{ line.name }} {{ line.tag }}</span>
              <span>{{ (line.outcome === 'returned' ? 'Returned {date}' : 'Closed {date}') | t: { date: (line.returnedAt | date: 'mediumDate') || '' } }}</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class EmployeeEquipmentComponent {
  readonly organizationId = input.required<string>();
  readonly employeeId = input.required<string>();
  /** Set once employment ended, so the list of returns is read. */
  readonly ended = input(false);

  private readonly inventory = inject(InventoryService);
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly items = signal<Ci[] | null>(null);
  protected readonly returns = signal<ReturnList | null>(null);
  protected readonly returned = signal<ReturnList['assets']>([]);
  protected readonly base = () => `/partner/org/${this.organizationId()}/inventory`;

  constructor() {
    effect(() => {
      const [organizationId, employeeId, ended] = [this.organizationId(), this.employeeId(), this.ended()];
      untracked(() => void this.load(organizationId, employeeId, ended));
    });
  }

  private async load(organizationId: string, employeeId: string, ended: boolean): Promise<void> {
    this.items.set(null);
    this.returns.set(null);
    this.returned.set([]);
    try {
      if (!(await this.inventory.connect(organizationId))) return;
      const [items, returns] = await Promise.all([this.inventory.ofEmployee(employeeId), ended ? this.inventory.returnsOf(employeeId) : null]);
      if (employeeId !== this.employeeId()) return;
      this.returns.set(returns);
      this.returned.set(returns?.assets.filter((line) => line.returnedAt) ?? []);
      this.items.set(items);
    } catch (error) {
      // The employee record is complete without it.
      console.info('[Inventory] Equipment not read.', error);
    }
  }
}
