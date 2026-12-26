import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PROBLEM_LABELS, PROBLEM_PILLS, PROBLEM_STATUSES, Problem, ProblemStatus } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

/** What keeps happening: several tickets with one cause. */
@Component({
  selector: 'app-problem-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <p class="m-0 text-sm text-slate-600">{{ 'When several tickets have the same cause, put them together here: find the cause once, and keep the solution for the next time.' | t }}</p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <select class="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:max-w-72" [ngModel]="status()" (ngModelChange)="status.set($event); load(false)" [attr.aria-label]="'Status' | t">
        <option value="">{{ 'Every status' | t }}</option>
        @for (item of statuses; track item) { <option [value]="item">{{ labels[item] | t }}</option> }
      </select>
      <a class="btn btn-small btn-main sm:ml-auto" [routerLink]="[base(), 'desk', 'problems', 'new']" data-testid="problem-new"><mat-icon>add</mat-icon>{{ 'New problem' | t }}</a>
    </div>
    @if (work.error()) { <p class="error mt-3" role="alert">{{ work.error() }}</p> }
    @if (list(); as problems) {
      <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="problems">
        @for (item of problems; track item.id) {
          <li><a [routerLink]="[base(), 'desk', 'problems', item.id]" class="flex items-start gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint">
            <span class="min-w-0 flex-1"><strong class="block break-words text-navy">{{ item.title }}</strong><span class="block text-xs text-slate-500">{{ item.number }} · {{ item.createdAt | date: 'mediumDate' }}@if (item.ciName) { · {{ item.ciName }} } · {{ (item.tickets.length === 1 ? '1 ticket' : '{count} tickets') | t: { count: item.tickets.length } }}</span></span>
            <span class="pill shrink-0" [class]="pills[item.status]">{{ labels[item.status] | t }}</span>
          </a></li>
        } @empty { <li class="p-8 text-center text-sm text-slate-600">{{ 'No problems here.' | t }}</li> }
      </ul>
      @if (last()) { <div class="mt-4 text-center"><button type="button" class="btn" [disabled]="work.busy()" (click)="load(true)">{{ 'Show more' | t }}</button></div> }
    } @else if (!work.error()) {
      <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ProblemListComponent {
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  protected readonly work = new Work();
  protected readonly statuses = PROBLEM_STATUSES;
  protected readonly labels = PROBLEM_LABELS;
  protected readonly pills = PROBLEM_PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly status = signal<ProblemStatus | ''>('');
  protected readonly list = signal<Problem[] | null>(null);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);

  constructor() {
    this.load(false);
  }
  protected load(next: boolean): void {
    void this.work.run(async () => {
      const page = await this.desk.problems(this.status(), next ? this.last() : null);
      this.list.update((list) => (next ? [...(list ?? []), ...page.items] : page.items));
      this.last.set(page.last);
    });
  }
}
