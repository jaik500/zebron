import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { TICKET_STATUS_INFO, TicketStatus } from '../../support/support.service';
import type { Ci } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';

interface TicketLine {
  id: string;
  number: string;
  subject: string;
  status: TicketStatus;
  createdAt: number | null;
  canOpen: boolean;
}

/** Tickets of an item (design 5.10): the counts come with the item; the list is read when this is opened. */
@Component({
  selector: 'app-item-tickets',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <section class="card p-4 sm:p-5" data-testid="item-tickets">
      <div class="flex flex-wrap items-center gap-2">
        <p class="m-0 min-w-0 flex-1 text-sm">
          <strong data-testid="tickets-open">{{ 'Open tickets: {count}' | t: { count: ci().tickets.open } }}</strong>
          <span class="text-slate-600"> · {{ 'This year: {count}' | t: { count: ci().tickets.thisYear } }} · {{ 'Sent to repair from a ticket this year: {count}' | t: { count: ci().tickets.repairThisYear } }}</span>
        </p>
        <button type="button" class="btn btn-small" (click)="report.emit()" data-testid="tickets-report"><mat-icon>report_problem</mat-icon>{{ 'Report a problem' | t }}</button>
      </div>
      @if (error()) {
        <p class="error mt-3" role="alert">{{ error() }}</p>
      }
      <ul class="m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm">
        @for (ticket of tickets(); track ticket.id) {
          <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <span class="min-w-0 flex-1 basis-56">
              @if (ticket.canOpen) {
                <a [routerLink]="['/support/tickets', ticket.id]" class="font-semibold break-words text-brand hover:underline">{{ ticket.subject }}</a>
              } @else {
                <strong class="break-words">{{ ticket.subject }}</strong>
              }
              <span class="block text-xs text-slate-500"><span translate="no">{{ ticket.number }}</span> · {{ ticket.createdAt | date: 'mediumDate' }}</span>
            </span>
            <span class="pill" [class]="info(ticket.status).classes">{{ info(ticket.status).label | t }}</span>
          </li>
        } @empty {
          @if (!loading() && !error()) { <li class="py-2 text-slate-500">{{ 'No tickets about this item.' | t }}</li> }
        }
      </ul>
      @if (loading()) {
        <div class="h-12 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
      } @else if (more()) {
        <button type="button" class="btn btn-small mt-2" (click)="load(true)">{{ 'Show more' | t }}</button>
      }
      @if (!inventory.isManager()) {
        <p class="hint mt-2">{{ 'You can open the tickets you sent. The others are for managers.' | t }}</p>
      }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class ItemTicketsComponent {
  readonly ci = input.required<Ci>();
  readonly report = output<void>();
  protected readonly inventory = inject(InventoryService);
  protected readonly tickets = signal<TicketLine[]>([]);
  protected readonly more = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      this.ci();
      untracked(() => void this.load(false));
    });
  }

  protected info(status: TicketStatus) {
    return TICKET_STATUS_INFO[status] ?? TICKET_STATUS_INFO.open;
  }

  protected async load(next: boolean): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    const ciId = this.ci().id;
    try {
      // An item without tickets needs no question to the server.
      const result = this.ci().tickets.total || next
        ? await this.inventory.call<{ tickets: TicketLine[]; more: boolean }>('tickets', { ciId, ...(next ? { before: this.tickets().at(-1)?.createdAt } : {}) })
        : { tickets: [], more: false };
      if (ciId !== this.ci().id) return;
      this.tickets.set(next ? [...this.tickets(), ...result.tickets] : result.tickets);
      this.more.set(result.more);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.loading.set(false);
    }
  }
}
