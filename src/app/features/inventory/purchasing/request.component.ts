import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { quantity } from '../stock/stock-model';
import { DECISION_LABELS, Decision, PurchaseRequest, REQUEST_PILLS, ROLE_LABELS, RequestLine, Step, Supplier, countedIn, requestLabel } from './purchase-model';
import { PurchaseService } from './purchase.service';

/** One purchase request: its lines, who approves it and who did, and what the person can do now. */
@Component({
  selector: 'app-purchase-request',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, NgTemplateOutlet, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[base(), 'requests']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All requests' | t }}</a>
    @if (request(); as r) {
      <section class="card mt-3 p-4">
        <div class="flex items-start gap-2">
          <h2 class="m-0 min-w-0 flex-1 text-lg font-semibold text-navy">{{ r.number || ('Draft' | t) }}</h2>
          <span class="pill" [class]="pills[r.status]" data-testid="request-status">{{ label(r) | t }}</span>
        </div>
        <p class="m-0 mt-1 text-sm text-slate-600">{{ r.requesterName }} · {{ (r.submittedAt ?? r.createdAt) | date: 'mediumDate' }}@if (r.storeName) { · {{ r.storeName }} }@if (r.neededBy) { · {{ 'Needed by {date}' | t: { date: (r.neededBy | date: 'mediumDate') || '' } }} }</p>
        @if (r.reason) { <p class="m-0 mt-2 text-sm break-words whitespace-pre-line">{{ r.reason }}</p> }
        @if (sentBack(); as line) { <p class="m-0 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{{ line.byName }}: {{ line.note }}</p> }

        <ul class="m-0 mt-3 list-none divide-y divide-slate-100 border-t border-slate-100 p-0 text-sm">
          @for (line of r.lines; track $index; let index = $index) {
            <li class="py-2.5" data-testid="request-line">
              <div class="flex items-start gap-3">
                <span class="min-w-0 flex-1"><strong class="block break-words">{{ line.name }}</strong><span class="text-xs text-slate-500">@if (r.type !== 'service') { {{ detail(line) }} }@if (line.supplierName && !choosing()) { · {{ line.supplierName }} }</span></span>
                @if (line.total || r.type !== 'service') { <span class="shrink-0 font-semibold">{{ price(line.total) }}</span> }
              </div>
              @if (choosing() && !line.poId) {
                <label class="field mt-1 max-w-sm">{{ 'Supplier' | t }}
                  <select [ngModel]="chosen()[index] || ''" (ngModelChange)="choose(index, $event)" data-testid="request-supplier">
                    <option value="">{{ 'Choose…' | t }}</option>
                    @for (item of suppliers(); track item.id) { @if (item.active) { <option [value]="item.id">{{ item.name }}</option> } }
                  </select>
                </label>
              }
            </li>
          }
        </ul>
        @if (r.type === 'service') {
          <dl class="m-0 grid gap-2 border-t border-slate-100 pt-2 text-sm" data-testid="request-answers">
            @for (item of r.answers; track $index) { <div><dt class="text-xs font-semibold text-slate-500">{{ item.question }}</dt><dd class="m-0 break-words whitespace-pre-line">{{ item.answer }}</dd></div> }
            <div><dt class="text-xs font-semibold text-slate-500">{{ 'Who does it' | t }}</dt><dd class="m-0">{{ r.doer?.name || ('Any manager' | t) }}</dd></div>
            @if (r.status === 'done') { <div><dt class="text-xs font-semibold text-slate-500">{{ 'Done by' | t }}</dt><dd class="m-0 break-words">{{ r.closedByName }}@if (r.doneNote) { : {{ r.doneNote }} }</dd></div> }
          </dl>
        } @else {
        <p class="m-0 border-t border-slate-200 pt-2 text-right font-semibold text-navy">{{ 'Total: {amount}' | t: { amount: price(r.total) } }}
          @if (r.totalBase !== null && r.currency !== r.baseCurrency) { <span class="block text-xs font-normal text-slate-500">{{ '= {amount} for the approval rules (1 {currency} = {rate})' | t: { amount: baseAmount(r), currency: r.currency, rate: r.rate ?? '' } }}</span> }
        </p>
        }
      </section>

      @if (r.rule) {
        <section class="card mt-3 p-4 text-sm">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Approval' | t }}</h3>
          <ol class="m-0 mt-2 grid list-none gap-1.5 p-0">
            @for (step of r.rule.steps; track $index; let index = $index) {
              <li class="flex items-start gap-2">
                <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px]" [class]="done(r, index) ? '!text-emerald-700' : '!text-slate-400'" aria-hidden="true">{{ done(r, index) ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                <span>{{ stepText(step) }}@if (r.status === 'submitted' && index === r.step) { <strong> · {{ 'waiting' | t }}</strong> }</span>
              </li>
            }
          </ol>
          @if (r.approvals.length) {
            <ul class="m-0 mt-3 grid list-none gap-1 border-t border-slate-100 p-0 pt-2" data-testid="request-decisions">
              @for (item of r.approvals; track $index) { <li>{{ decisions[item.decision] | t }} · {{ item.byName }} · <span class="text-slate-500">{{ item.at | date: 'short' }}</span>@if (item.note) { <span class="block break-words text-slate-600">{{ item.note }}</span> }</li> }
            </ul>
          }
        </section>
      }

      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }

      @if (canDecide()) {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4" data-testid="request-decide">
          <label class="field">{{ 'Note (needed to send back or reject)' | t }}<textarea rows="2" maxlength="500" [ngModel]="note()" (ngModelChange)="note.set($event)" data-testid="decision-note"></textarea></label>
          @if (choosing()) { <ng-container [ngTemplateOutlet]="place" /> }
          <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" class="btn btn-main" (click)="decide('approve')" [disabled]="busy()" data-testid="approve">{{ 'Approve' | t }}</button>
            @if (lastStep(r) && r.type !== 'service') { <button type="button" class="btn btn-line" (click)="approveAndOrder()" [disabled]="busy()" data-testid="approve-order">{{ (choosing() ? 'Approve and create the orders' : 'Approve and create PO') | t }}</button> }
            <button type="button" class="btn" (click)="decide('change')" [disabled]="busy()" data-testid="send-back">{{ 'Send back' | t }}</button>
            <button type="button" class="btn btn-risk" (click)="decide('reject')" [disabled]="busy()" data-testid="reject">{{ 'Reject' | t }}</button>
          </div>
        </section>
      } @else if (r.status === 'submitted') {
        <p class="hint m-0 mt-3">{{ (own() ? 'You will get a notification when it is decided. Nobody approves their own request.' : 'This step waits for someone else.') | t }}</p>
      }

      @if (canFinish()) {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4" data-testid="service-finish">
          <label class="field">{{ 'Note for the person (optional)' | t }}<textarea rows="2" maxlength="500" [ngModel]="note()" (ngModelChange)="note.set($event)" data-testid="service-note"></textarea></label>
          <button type="button" class="btn btn-main justify-self-start" (click)="finish()" [disabled]="busy()" data-testid="service-done"><mat-icon>done</mat-icon>{{ 'The service is done' | t }}</button>
        </section>
      }

      @if (r.status === 'approved' && inventory.isManager() && (r.type !== 'service' || r.total > 0)) {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4">
          @if (choosing()) {
            <ng-container [ngTemplateOutlet]="place" />
            <button type="button" class="btn btn-main justify-self-start" (click)="order()" [disabled]="busy()" data-testid="create-orders">{{ 'Create the orders' | t }}</button>
          } @else {
            <button type="button" class="btn btn-main justify-self-start" (click)="startChoosing()" [disabled]="busy()" data-testid="choose-suppliers"><mat-icon>shopping_cart</mat-icon>{{ 'Create purchase orders' | t }}</button>
          }
        </section>
      }
      <ng-template #place>
        <label class="field max-w-sm">{{ 'Deliver to' | t }}
          <select [ngModel]="storeId()" (ngModelChange)="storeId.set($event)" data-testid="order-place">
            <option value="">{{ 'Choose…' | t }}</option>
            @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select>
        </label>
        <p class="hint m-0">{{ 'Choose a supplier on each line. Each supplier gets one order, as a draft you can still check.' | t }} <a class="font-semibold text-brand hover:underline" [routerLink]="[base(), 'suppliers']">{{ 'Suppliers' | t }}</a></p>
      </ng-template>

      @if (r.poIds.length && inventory.isManager()) {
        <section class="card mt-3 p-4 text-sm">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Purchase orders' | t }}</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (poId of r.poIds; track poId) { <a class="btn btn-small" [routerLink]="[base(), 'orders', poId]" data-testid="request-order">{{ orderName(r, poId) }}</a> }
          </div>
        </section>
      }

      <div class="mt-3 flex flex-wrap gap-2">
        @if (own() && (r.status === 'draft' || r.status === 'changes_requested')) { <a class="btn btn-main" [routerLink]="r.type === 'service' ? [base(), 'requests', 'service'] : [base(), 'requests', r.id, 'edit']" [queryParams]="r.type === 'service' ? { request: r.id } : null" data-testid="request-edit">{{ 'Change and send' | t }}</a> }
        @if (withdrawable()) {
          @if (asking()) {
            <button type="button" class="btn btn-risk" (click)="withdraw()" [disabled]="busy()">{{ (r.status === 'draft' ? 'Yes, delete it' : r.status === 'approved' ? 'Yes, close it' : 'Yes, take it back') | t }}</button>
            <button type="button" class="btn" (click)="asking.set(false)">{{ 'No' | t }}</button>
          } @else {
            <button type="button" class="btn" (click)="asking.set(true)" data-testid="request-withdraw">{{ (r.status === 'draft' ? 'Delete the draft' : r.status !== 'approved' ? 'Take it back' : r.type === 'service' ? 'Close: no longer needed' : 'Close without ordering the rest') | t }}</button>
          }
        }
      </div>
    } @else if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    } @else {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class PurchaseRequestComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly label = requestLabel;
  protected readonly pills = REQUEST_PILLS;
  protected readonly decisions = DECISION_LABELS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly request = signal<PurchaseRequest | null>(null);
  protected readonly suppliers = signal<Supplier[]>([]);
  /** The supplier of each line, for the orders. */
  protected readonly chosen = signal<string[]>([]);
  protected readonly choosing = signal(false);
  protected readonly storeId = signal('');
  protected readonly note = signal('');
  protected readonly asking = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly own = computed(() => this.request()?.requesterUid === this.purchases.uid());
  protected readonly canDecide = computed(() => this.request()?.status === 'submitted' && this.request()!.waitingFor.includes(this.purchases.uid()));
  protected readonly withdrawable = computed(() => {
    const request = this.request();
    return Boolean(request && ((this.own() && ['draft', 'submitted', 'changes_requested'].includes(request.status)) || (request.status === 'approved' && (this.own() || this.inventory.isManager()))));
  });
  /** A service is finished by who does it, or by a manager. */
  protected readonly canFinish = computed(() => {
    const request = this.request();
    return Boolean(request?.type === 'service' && ['approved', 'ordered'].includes(request.status) && (this.inventory.isManager() || (this.inventory.isStaff() && request.doer?.uid === this.purchases.uid())));
  });
  protected readonly sentBack = computed(() => {
    const request = this.request();
    return request && ['changes_requested', 'rejected'].includes(request.status) ? (request.approvals.at(-1) ?? null) : null;
  });

  constructor() {
    inject(InventoryBar).use({});
    effect(() => {
      const id = this.params()?.get('requestId') ?? '';
      untracked(() => void this.load(id));
    });
  }

  private async load(id: string): Promise<void> {
    this.choosing.set(false);
    this.asking.set(false);
    try {
      const request = await this.purchases.request(id);
      this.request.set(request);
      if (!request) return this.error.set(this.i18n.t('This request no longer exists.'));
      this.storeId.set(request.storeId);
      this.chosen.set(request.lines.map((line) => line.supplierId));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected detail(line: RequestLine): string {
    const language = this.i18n.language();
    const packs = line.per ? ` ${line.perName || this.i18n.t('carton')} (× ${quantity(line.per, line.unit, language)})` : '';
    return `${quantity(line.qty, countedIn(line), language)}${packs} × ${this.price(line.unitPrice)}`;
  }
  protected price(value: number): string {
    return money(value, this.request()!.currency, this.i18n.language());
  }
  protected baseAmount(request: PurchaseRequest): string {
    return money(request.totalBase, request.baseCurrency, this.i18n.language());
  }
  protected stepText(step: Step): string {
    if (step.role !== 'people') return this.i18n.t(ROLE_LABELS[step.role]);
    const names = step.people.map((item) => item.name).join(', ');
    return step.people.length < 2 ? names : this.i18n.t(step.all ? 'All of: {names}' : 'One of: {names}', { names });
  }
  protected done(request: PurchaseRequest, step: number): boolean {
    return ['approved', 'ordered'].includes(request.status) || (request.status === 'submitted' && step < request.step);
  }
  /** Whether this approval may be the last: with "all of these people", others may still be missing. */
  protected lastStep(request: PurchaseRequest): boolean {
    const steps = request.rule?.steps ?? [];
    const step = steps[request.step];
    const given = request.approvals.filter((item) => item.round === request.round && item.step === request.step && item.decision === 'approve').length;
    return request.step === steps.length - 1 && (step.role !== 'people' || !step.all || given >= step.people.length - 1);
  }
  protected orderName(request: PurchaseRequest, poId: string): string {
    return request.lines.find((line) => line.poId === poId)?.supplierName || this.i18n.t('Purchase order');
  }

  protected choose(index: number, supplierId: string): void {
    // The first choice fills the lines that have none.
    this.chosen.update((list) => list.map((item, at) => (at === index ? supplierId : item || supplierId)));
  }

  protected async startChoosing(): Promise<void> {
    this.error.set('');
    try {
      const [suppliers] = await Promise.all([this.purchases.suppliers(), this.inventory.loadLists()]);
      this.suppliers.set(suppliers);
      if (!this.storeId() && this.inventory.locations().length === 1) this.storeId.set(this.inventory.locations()[0].id);
      this.choosing.set(true);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  private missing(): boolean {
    const line = this.request()!.lines.find((item, index) => !item.poId && !this.chosen()[index]);
    if (line) this.error.set(this.inventory.message('ZINV-PO-003', '{name}: choose a supplier.', { name: line.name }));
    else if (!this.storeId()) this.error.set(this.inventory.message('ZINV-PO-003', 'Choose where the goods are delivered.'));
    return Boolean(line) || !this.storeId();
  }

  protected async approveAndOrder(): Promise<void> {
    if (!this.choosing()) return this.startChoosing();
    if (!this.missing()) await this.decide('approve', true);
  }

  protected decide(decision: Decision['decision'], createOrders = false): Promise<void> {
    const request = this.request()!;
    if (decision !== 'approve' && !this.note().trim()) {
      this.error.set(this.inventory.message('ZINV-REQ-005', 'Write why, so the requester knows what to do.'));
      return Promise.resolve();
    }
    return this.run(async () => {
      const { poIds } = await this.inventory.call<{ poIds: string[] }>('decideRequest', {
        requestId: request.id, decision, note: this.note(), step: request.step, round: request.round, ...(createOrders ? { createOrders, suppliers: this.chosen(), storeId: this.storeId() } : {}),
      });
      this.note.set('');
      return poIds;
    });
  }

  protected order(): Promise<void> {
    if (this.missing()) return Promise.resolve();
    return this.run(async () => (await this.inventory.call<{ poIds: string[] }>('createOrders', { requestId: this.request()!.id, suppliers: this.chosen(), storeId: this.storeId() })).poIds);
  }

  protected finish(): Promise<void> {
    return this.run(async () => {
      await this.inventory.call('finishService', { requestId: this.request()!.id, note: this.note() });
      this.note.set('');
      return [];
    });
  }

  protected withdraw(): Promise<void> {
    const draft = this.request()!.status === 'draft';
    return this.run(async () => {
      await this.inventory.call('withdrawRequest', { requestId: this.request()!.id });
      if (draft) void this.router.navigate([this.base(), 'requests'], { replaceUrl: true });
      return draft ? null : [];
    });
  }

  /** The orders made (one: it opens); null: the page is left. */
  private async run(work: () => Promise<string[] | null>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const poIds = await work();
      this.toast.success(this.i18n.t('Saved.'));
      if (poIds?.length === 1) void this.router.navigate([this.base(), 'orders', poIds[0]]);
      else if (poIds) await this.load(this.request()!.id);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
