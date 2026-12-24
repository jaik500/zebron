import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { APPROVAL_ICONS, APPROVAL_LABELS, Approval } from './approvals-model';
import { ApprovalsService } from './approvals.service';

/** My approvals: requests, planned changes and counts waiting for this person, the longest first. Decided on their own pages. */
@Component({
  selector: 'app-inventory-approvals',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (approvals.error()) {
      <p class="card error m-0 p-4" role="alert">{{ approvals.error() }}</p>
    } @else if (approvals.items(); as items) {
      <ul class="card m-0 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="approvals">
        @for (item of items; track item.kind + item.id) {
          <li>
            <a [routerLink]="[base()].concat(item.path)" class="flex items-start gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint" [attr.data-testid]="'approval-' + item.kind">
              <mat-icon aria-hidden="true" class="mt-0.5 !h-5 !w-5 shrink-0 !text-[20px] text-brand">{{ icons[item.kind] }}</mat-icon>
              <span class="min-w-0 flex-1">
                <strong class="block break-words text-navy">{{ item.title }}@if (item.more) { {{ '+ {count} more' | t: { count: item.more } }} }</strong>
                <span class="block text-xs text-slate-500">{{ labels[item.kind] | t }} · {{ item.number }} · {{ item.byName }}</span>
                @if (item.startAt) { <span class="block text-xs text-slate-500">{{ 'Planned for {date}' | t: { date: day(item.startAt, true) } }}</span> }
              </span>
              <span class="shrink-0 text-right">
                @if (item.total !== null) { <span class="block font-semibold">{{ price(item) }}</span> }
                @if (item.since) { <span class="block text-xs text-slate-500">{{ 'Since {date}' | t: { date: day(item.since) } }}</span> }
              </span>
            </a>
          </li>
        } @empty {
          <li class="p-8 text-center text-sm text-slate-600">{{ 'Nothing waits for you.' | t }}</li>
        }
      </ul>
    } @else {
      <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ApprovalsComponent {
  private readonly inventory = inject(InventoryService);
  private readonly i18n = inject(I18nService);
  protected readonly approvals = inject(ApprovalsService);
  protected readonly labels = APPROVAL_LABELS;
  protected readonly icons = APPROVAL_ICONS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);

  constructor() {
    inject(InventoryBar).use({});
    // Fresh each time it is opened, with what was read before on screen meanwhile. The first time the service is reading already.
    if (this.approvals.items() || this.approvals.error()) void this.approvals.load();
  }

  /** In the person's language (the date pipe always writes English). */
  protected day(at: number, time = false): string {
    return new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium', ...(time ? { timeStyle: 'short' as const } : {}) }).format(at);
  }

  protected price(item: Approval): string {
    return money(item.total, item.currency, this.i18n.language());
  }
}
