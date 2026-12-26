import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { doc, getDoc } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { dueState } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { DueLine, REMINDER_ICONS, REMINDER_LABELS, Reminders, dueLink, groupDue } from './care-model';

/** What needs attention today (design 12.2): one document made each morning, one read. */
@Component({
  selector: 'app-inventory-reminders',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <p class="m-0 text-sm text-slate-600">
        {{ 'What needs attention. This list is made every morning at 6; managers get one notification for what is new.' | t }}
        @if (reminders()?.at; as at) { <span class="text-slate-500">{{ 'Made {date}.' | t: { date: (at | date: 'medium') || '' } }}</span> }
      </p>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
      @if (reminders(); as list) {
        <div class="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2" data-testid="reminders">
          @for (group of groups(); track group.kind) {
            <section class="card p-4" [attr.data-testid]="'due-' + group.kind">
              <h2 class="m-0 flex items-center gap-2 text-sm font-semibold text-navy">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] text-brand">{{ icons[group.kind] }}</mat-icon>{{ labels[group.kind] | t }}
                <span class="pill bg-slate-100 text-slate-700">{{ list.counts[group.kind] }}</span>
              </h2>
              <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
                @for (line of group.lines; track line.id) {
                  <li class="flex items-baseline gap-2 py-2">
                    <a [routerLink]="link(line)" class="min-w-0 flex-1 font-semibold break-words text-brand hover:underline">{{ line.name }}@if (line.detail) { <span class="block text-xs font-normal text-slate-500">{{ line.detail }}</span> }</a>
                    <span class="shrink-0 text-xs text-slate-600" [class.!text-red-700]="line.kind !== 'low' && due(line) === 'past'">
                      @if (line.kind === 'low') { {{ '{count} left' | t: { count: line.qty ?? 0 } }} } @else { {{ line.date | date: 'mediumDate' }} }
                    </span>
                  </li>
                }
              </ul>
            </section>
          } @empty {
            <p class="card m-0 border-dashed p-8 text-center text-sm text-slate-600 lg:col-span-2">{{ 'Nothing needs attention today.' | t }}</p>
          }
        </div>
        @if (list.more) { <p class="hint mt-3">{{ '{count} more are not shown. Deal with these first.' | t: { count: list.more } }}</p> }
      } @else if (!error()) {
        <div class="mt-4 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      }
      <button type="button" class="btn btn-small mt-4" [disabled]="busy()" (click)="refresh()" data-testid="reminders-refresh"><mat-icon>refresh</mat-icon>{{ (busy() ? 'Working it out…' : 'Work it out again') | t }}</button>
    }
  `,
  styles: [FIELD_STYLES],
})
export class RemindersComponent {
  protected readonly inventory = inject(InventoryService);
  protected readonly icons = REMINDER_ICONS;
  protected readonly labels = REMINDER_LABELS;
  protected readonly reminders = signal<Reminders | null>(null);
  protected readonly groups = computed(() => groupDue(this.reminders()?.lines ?? []));
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  protected link(line: DueLine): string[] {
    if (line.kind === 'ticket') return ['/support/tickets', line.id];
    return [`/partner/org/${this.inventory.organizationId()}/inventory`, ...dueLink(line)];
  }

  protected due(line: DueLine): string {
    return dueState(line.date);
  }

  private async load(): Promise<void> {
    try {
      const snapshot = await getDoc(doc(this.inventory.database(), 'tenants', this.inventory.organizationId(), 'daily', 'reminders'));
      const data = snapshot.data();
      this.reminders.set({ day: data?.['day'] ?? '', lines: data?.['lines'] ?? [], counts: data?.['counts'] ?? {}, more: data?.['more'] ?? 0, at: data?.['at']?.toMillis?.() ?? null });
      this.error.set('');
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async refresh(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.inventory.call('refreshReminders');
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
