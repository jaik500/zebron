import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { TICKET_STATUS_INFO, TicketStatus } from '../../support/support.service';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { ItemFindComponent } from './item-find.component';
import { PROBLEM_LABELS, PROBLEM_PILLS, PROBLEM_STATUSES, Problem } from './service-desk-model';
import { ServiceDeskService } from './service-desk.service';
import { Work } from './work';

interface TicketLine {
  id: string;
  number: string;
  subject: string;
  status: TicketStatus | null;
  createdAt: number | null;
}
type Fields = Pick<Problem, 'title' | 'description' | 'status' | 'ciId' | 'ciName' | 'cause' | 'workaround' | 'solution'>;

/** One problem: what keeps happening, its cause and solution, and the tickets it explains. */
@Component({
  selector: 'app-problem',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, ItemFindComponent],
  template: `
    <a [routerLink]="[base(), 'desk']" [queryParams]="{ section: 'problems' }" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All problems' | t }}</a>
    @if (work.error()) { <p class="error mt-3" role="alert">{{ work.error() }}</p> }
    @if (fields(); as f) {
      <form class="card mt-3 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="problem-form">
        <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
          <h2 class="m-0 min-w-0 flex-1 text-lg font-semibold text-navy">{{ problem()?.number || ('New problem' | t) }}</h2>
          @if (problem(); as p) { <span class="pill" [class]="pills[p.status]" data-testid="problem-status">{{ labels[p.status] | t }}</span> }
        </div>
        <label class="field sm:col-span-2">{{ 'What keeps happening' | t }}<input name="title" maxlength="120" required [(ngModel)]="f.title" [placeholder]="'For example: the internet stops every afternoon' | t" data-testid="problem-title" /></label>
        <label class="field sm:col-span-2">{{ 'Details (optional)' | t }}<textarea name="description" rows="2" maxlength="1000" [(ngModel)]="f.description"></textarea></label>
        <div class="sm:col-span-2">
          @if (f.ciId) {
            <p class="m-0 text-[0.8125rem] font-semibold">{{ 'Where it may come from' | t }}</p>
            <p class="m-0 mt-1 flex items-center gap-2 text-sm"><a class="min-w-0 font-semibold break-words text-brand hover:underline" [routerLink]="[base(), 'item', f.ciId]">{{ f.ciName }}</a><button type="button" class="btn btn-small" (click)="suspect('', '')">{{ 'Choose another' | t }}</button></p>
          } @else {
            <app-item-find [label]="'Where it may come from (optional)' | t" (picked)="suspect($event.id, $event.name)" />
          }
        </div>
        <label class="field">{{ 'Status' | t }}<select name="status" [(ngModel)]="f.status" data-testid="problem-choose">@for (item of statuses; track item) { <option [value]="item">{{ labels[item] | t }}</option> }</select></label>
        <span class="hidden sm:block"></span>
        <label class="field">{{ 'Cause' | t }}<textarea name="cause" rows="3" maxlength="1000" [(ngModel)]="f.cause" data-testid="problem-cause"></textarea></label>
        <label class="field">{{ 'What to do in the meantime' | t }}<textarea name="workaround" rows="3" maxlength="1000" [(ngModel)]="f.workaround"></textarea></label>
        <label class="field sm:col-span-2">{{ 'Solution' | t }}<textarea name="solution" rows="3" maxlength="1000" [(ngModel)]="f.solution" data-testid="problem-solution"></textarea></label>
        <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" class="btn btn-main" [disabled]="work.busy()" data-testid="problem-save">{{ (work.busy() ? 'Saving…' : 'Save') | t }}</button>
          @if (f.ciId) { <a class="btn" [routerLink]="[base(), 'desk', 'changes', 'new']" [queryParams]="{ item: f.ciId }"><mat-icon>event</mat-icon>{{ 'Plan a change' | t }}</a> }
        </div>
      </form>
      @if (problem()) {
        <section class="card mt-3 p-4 text-sm" data-testid="problem-tickets">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Tickets' | t }} ({{ tickets().length }})</h3>
          <p class="hint m-0 mt-1">{{ 'To add one, open the ticket and choose the problem there. Solving a problem does not close its tickets: answer each person.' | t }}</p>
          <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0">
            @for (ticket of tickets(); track ticket.id) {
              <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <a [routerLink]="['/support/tickets', ticket.id]" class="min-w-0 flex-1 basis-48 font-semibold break-words text-brand hover:underline">{{ ticket.subject }}<span class="block text-xs font-normal text-slate-500"><span translate="no">{{ ticket.number }}</span>@if (ticket.createdAt) { · {{ ticket.createdAt | date: 'mediumDate' }} }</span></a>
                @if (ticket.status; as status) { <span class="pill" [class]="info[status].classes">{{ info[status].label | t }}</span> }
                <button type="button" class="text-xs font-semibold text-red-700 hover:underline" [disabled]="work.busy()" (click)="takeOff(ticket)">{{ 'Take off' | t }}</button>
              </li>
            } @empty { <li class="py-2 text-slate-500">{{ 'No tickets yet.' | t }}</li> }
          </ul>
        </section>
      }
    } @else if (!work.error()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ProblemComponent {
  private readonly inventory = inject(InventoryService);
  private readonly desk = inject(ServiceDeskService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);
  protected readonly work = new Work();
  protected readonly statuses = PROBLEM_STATUSES;
  protected readonly labels = PROBLEM_LABELS;
  protected readonly pills = PROBLEM_PILLS;
  protected readonly info = TICKET_STATUS_INFO;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly problem = signal<Problem | null>(null);
  protected readonly fields = signal<Fields | null>(null);
  protected readonly tickets = signal<TicketLine[]>([]);
  private newId = requestId();

  constructor() {
    inject(InventoryBar).use({});
    effect(() => {
      const id = this.params()?.get('problemId') ?? '';
      untracked(() => void this.work.run(() => this.load(id)));
    });
  }

  private async load(id: string): Promise<void> {
    if (id === 'new') {
      this.problem.set(null);
      this.newId = requestId();
      const item = this.route.snapshot.queryParamMap.get('item');
      const ci = item ? await this.inventory.item(item) : null;
      this.fields.set({ title: '', description: '', status: 'open', ciId: ci?.id ?? '', ciName: ci?.name ?? '', cause: '', workaround: '', solution: '' });
      return;
    }
    const problem = await this.desk.problem(id);
    if (!problem) throw new Error(this.inventory.message('ZINV-PRB-002', 'This problem no longer exists. Reload the page.'));
    const { title, description, status, ciId, ciName, cause, workaround, solution } = problem;
    this.problem.set(problem);
    this.fields.set({ title, description, status, ciId, ciName, cause, workaround, solution });
    this.tickets.set(problem.tickets.map((ticket) => ({ ...ticket, status: null, createdAt: null })));
    if (problem.tickets.length) this.tickets.set((await this.inventory.call<{ tickets: TicketLine[] }>('problemTickets', { problemId: id })).tickets);
  }

  protected async save(): Promise<void> {
    const { ciId, ciName: _, ...problem } = this.fields()!;
    const id = this.problem()?.id ?? this.newId;
    const ticketId = this.route.snapshot.queryParamMap.get('ticket') ?? undefined;
    const done = await this.work.run(async () => {
      await this.inventory.call('saveProblem', { problemId: id, problem, ciId, ticketId: this.problem() ? undefined : ticketId });
      this.toast.success(this.i18n.t('Saved.'));
      if (this.problem()) await this.load(id);
    });
    if (done && !this.problem()) void this.router.navigate([this.base(), 'desk', 'problems', id], { replaceUrl: true });
  }

  protected suspect(ciId: string, ciName: string): void {
    this.fields.update((fields) => fields && { ...fields, ciId, ciName });
  }

  protected takeOff(ticket: TicketLine): void {
    void this.work.run(async () => {
      await this.inventory.call('problemTicket', { problemId: this.problem()!.id, ticketId: ticket.id, remove: true });
      this.tickets.update((list) => list.filter((item) => item.id !== ticket.id));
    });
  }
}
