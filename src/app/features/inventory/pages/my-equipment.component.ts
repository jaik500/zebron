import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { Ci, STATUS_CLASSES, STATUS_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

/** My equipment: what the organization gave to the person signed in, and "I received it". */
@Component({
  selector: 'app-my-equipment',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <p class="m-0 text-sm text-slate-600">{{ 'What this organization gave you to use. Confirm each item when you receive it.' | t }}</p>
    @if (missing()) {
      <p class="card m-0 mt-3 p-4 text-sm">{{ 'The item you scanned is not one of yours. Ask a manager of the organization.' | t }}</p>
    }
    @if (error()) {
      <p class="error mt-4" role="alert">{{ error() }}</p>
    } @else if (items() === null) {
      <div class="mt-4 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <ul class="m-0 mt-4 grid grid-cols-1 list-none gap-3 p-0 sm:grid-cols-2" data-testid="my-equipment">
        @for (ci of items(); track ci.id) {
          <li class="card p-4">
            <div class="flex items-start gap-2">
              <div class="min-w-0 flex-1">
                <h2 class="m-0 text-base font-semibold break-words text-navy">{{ ci.name }}</h2>
                <p class="m-0 text-sm text-slate-600">{{ ci.tag }}@if (ci.serial) { · S/N {{ ci.serial }} }</p>
              </div>
              <span class="pill" [class]="statusClasses[ci.status]">{{ statusLabels[ci.status] | t }}</span>
            </div>
            <p class="m-0 mt-2 text-sm text-slate-600">
              {{ 'since {date}' | t: { date: (ci.assignee?.since | date: 'mediumDate') || '' } }}
              @if (ci.returnDue && ci.returnDue !== 'employment_end') { · {{ 'Return due {date}' | t: { date: (ci.returnDue | date: 'mediumDate') || '' } }} }
            </p>
            @if (ci.assignee?.confirmedAt) {
              <p class="m-0 mt-2 flex items-center gap-1 text-sm text-emerald-700"><mat-icon class="!h-5 !w-5 !text-[20px]">task_alt</mat-icon>{{ 'You confirmed it on {date}' | t: { date: (ci.assignee?.confirmedAt | date: 'mediumDate') || '' } }}</p>
            } @else {
              <button type="button" class="btn btn-main mt-3 w-full" (click)="confirm(ci)" data-testid="confirm-receipt"><mat-icon>task_alt</mat-icon>{{ 'Confirm receipt' | t }}</button>
            }
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" class="btn btn-small" (click)="report(ci)" data-testid="report-problem"><mat-icon>report_problem</mat-icon>{{ 'Report a problem' | t }}</button>
              @if (ci.tickets.open) {
                <a class="text-sm font-semibold text-brand hover:underline" routerLink="/support" [queryParams]="{ tab: 'mine' }">{{ 'Open tickets: {count}' | t: { count: ci.tickets.open } }}</a>
              }
            </div>
          </li>
        } @empty {
          <li class="card border-dashed p-8 text-center text-sm text-slate-600 sm:col-span-2">{{ 'You have no equipment from this organization.' | t }}</li>
        }
      </ul>
    }
  `,
  styles: [FIELD_STYLES],
})
export class MyEquipmentComponent {
  private readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly statusClasses = STATUS_CLASSES;
  protected readonly items = signal<Ci[] | null>(null);
  protected readonly error = signal('');
  protected readonly missing = signal(false);
  /** The tag of a QR link opened by a member. */
  private readonly tag = (inject(ActivatedRoute).snapshot.queryParamMap.get('tag') ?? '').toUpperCase();

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const items = await this.inventory.mine();
      this.missing.set(Boolean(this.tag) && !items.some((item) => item.tag === this.tag));
      this.items.set(items);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async report(ci: Ci): Promise<void> {
    if (await this.dialogs.report(ci)) await this.load();
  }

  protected async confirm(ci: Ci): Promise<void> {
    if (!(await this.dialogs.move(ci, 'confirm'))) return;
    this.toast.success(this.i18n.t('Thank you. The receipt is confirmed.'));
    await this.load();
  }
}
