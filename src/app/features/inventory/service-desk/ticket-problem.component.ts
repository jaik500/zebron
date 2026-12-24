import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PROBLEM_LABELS, PROBLEM_PILLS, Problem } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

/** On a support ticket, for managers: the problem it belongs to, with what is known about it. */
@Component({
  selector: 'app-ticket-problem',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <section class="card mb-4 p-4 text-sm" data-testid="ticket-problem">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="m-0 flex-1 text-sm font-semibold text-navy">{{ 'Part of a problem' | t }}</h2>
        @if (!choosing()) { <button type="button" class="btn btn-small" [disabled]="work.busy()" (click)="choose()" data-testid="ticket-problem-add"><mat-icon>join_inner</mat-icon>{{ 'Put with a problem' | t }}</button> }
      </div>
      @for (problem of problems(); track problem.id) {
        <div class="mt-2 rounded-xl border border-slate-200 p-3">
          <p class="m-0 flex flex-wrap items-center gap-2"><a class="min-w-0 flex-1 font-semibold break-words text-brand hover:underline" [routerLink]="[base(), 'desk', 'problems', problem.id]">{{ problem.number }} · {{ problem.title }}</a><span class="pill" [class]="pills[problem.status]">{{ labels[problem.status] | t }}</span></p>
          @if (problem.solution) { <p class="m-0 mt-1 break-words whitespace-pre-line"><strong>{{ 'Solution' | t }}:</strong> {{ problem.solution }}</p> }
          @else if (problem.workaround) { <p class="m-0 mt-1 break-words whitespace-pre-line"><strong>{{ 'What to do in the meantime' | t }}:</strong> {{ problem.workaround }}</p> }
        </div>
      } @empty { @if (!choosing()) { <p class="hint m-0 mt-1">{{ 'When several tickets have the same cause, put them together.' | t }}</p> } }
      @if (choosing()) {
        <div class="mt-3 flex flex-wrap items-end gap-2">
          @if (open().length) {
            <label class="field min-w-0 flex-1 basis-56">{{ 'Problem' | t }}<select [(ngModel)]="problemId" data-testid="ticket-problem-choose"><option value="">{{ 'Choose…' | t }}</option>@for (item of open(); track item.id) { <option [value]="item.id">{{ item.number }} · {{ item.title }}</option> }</select></label>
            <button type="button" class="btn btn-main" [disabled]="work.busy()" (click)="add()">{{ 'Add' | t }}</button>
          }
          <a class="btn" [routerLink]="[base(), 'desk', 'problems', 'new']" [queryParams]="{ ticket: ticketId(), item: itemId() || null }" data-testid="ticket-problem-new">{{ 'New problem' | t }}</a>
          <button type="button" class="btn" (click)="choosing.set(false)">{{ 'Cancel' | t }}</button>
        </div>
      }
      @if (work.error()) { <p class="error mt-2" role="alert">{{ work.error() }}</p> }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class TicketProblemComponent {
  readonly ticketId = input.required<string>();
  /** The first item of the ticket: where a new problem may come from. */
  readonly itemId = input('');
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  protected readonly work = new Work();
  protected readonly labels = PROBLEM_LABELS;
  protected readonly pills = PROBLEM_PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly problems = signal<Problem[]>([]);
  protected readonly open = signal<Problem[]>([]);
  protected readonly choosing = signal(false);
  protected problemId = '';

  constructor() {
    effect(() => {
      const id = this.ticketId();
      untracked(() => void this.work.run(async () => this.problems.set(await this.desk.problemsOfTicket(id))));
    });
  }

  protected choose(): void {
    void this.work.run(async () => {
      const known = new Set(this.problems().map((item) => item.id));
      this.open.set((await this.desk.openProblems()).filter((item) => !known.has(item.id)));
      this.choosing.set(true);
    });
  }
  protected add(): void {
    if (!this.problemId) return;
    void this.work.run(async () => {
      await this.inventory.call('problemTicket', { problemId: this.problemId, ticketId: this.ticketId() });
      this.problems.set(await this.desk.problemsOfTicket(this.ticketId()));
      this.problemId = '';
      this.choosing.set(false);
    });
  }
}
