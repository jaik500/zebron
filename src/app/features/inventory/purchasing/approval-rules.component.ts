import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CURRENCIES } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { Approvals, Approver, DEFAULT_TOLERANCE, MAX_RULES, MAX_STEPS, ROLE_LABELS, Step, StepRole, defaultApprovals } from './purchase-model';
import { PurchaseService } from './purchase.service';

interface Limit extends Approver {
  limit: number | null;
  storeIds: string[];
}

/** Rules → Approvals (design 10.6): who approves up to which amount, personal limits and exchange rates. */
@Component({
  selector: 'app-approval-rules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (rules(); as list) {
      <form class="mt-4 grid grid-cols-1 gap-4" (ngSubmit)="save()" data-testid="approval-rules">
        <section class="card p-4 sm:p-5">
          <p class="m-0 text-sm text-slate-600">{{ 'Each purchase request follows the rule of its total amount. Nobody approves their own request.' | t }}</p>
          @if (stale()) { <p class="m-0 mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{{ 'The currency of the organization has changed. Check the amounts and the exchange rates, then save.' | t }}</p> }
          @for (rule of list; track $index; let index = $index) {
            <div class="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3" data-testid="approval-rule">
              <div class="flex items-end gap-2">
                <label class="field min-w-0 flex-1">{{ 'From this amount ({currency})' | t: { currency: currency } }}<input type="number" min="0" step="any" [name]="'from' + index" [(ngModel)]="rule.from" [disabled]="index === 0" data-testid="rule-from" /></label>
                @if (index > 0) { <button type="button" class="pb-2 text-red-700" (click)="list.splice(index, 1)" [attr.aria-label]="'Remove this rule' | t"><mat-icon>delete</mat-icon></button> }
              </div>
              @for (step of rule.steps; track $index; let at = $index) {
                <div class="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2">
                  <div class="flex items-end gap-2">
                    <label class="field min-w-0 flex-1">{{ 'Step {number}: approved by' | t: { number: at + 1 } }}
                      <select [name]="'role' + index + '-' + at" [ngModel]="step.role" (ngModelChange)="setRole(step, $event)" data-testid="rule-role">@for (role of roles; track role) { <option [value]="role">{{ roleLabels[role] | t }}</option> }</select>
                    </label>
                    @if (rule.steps.length > 1) { <button type="button" class="pb-2 text-red-700" (click)="rule.steps.splice(at, 1)" [attr.aria-label]="'Remove this step' | t"><mat-icon>delete</mat-icon></button> }
                  </div>
                  @if (step.role === 'people') {
                    <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      @for (person of people(); track person.uid) { <label class="inline-flex items-center gap-1.5"><input type="checkbox" [checked]="has(step, person)" (change)="toggle(step, person)" />{{ person.name }}</label> }
                    </div>
                    @if (step.people.length > 1) { <label class="flex items-center gap-2 text-sm"><input type="checkbox" [name]="'all' + index + '-' + at" [(ngModel)]="step.all" />{{ 'All of them must approve (otherwise any one of them)' | t }}</label> }
                  }
                </div>
              }
              @if (rule.steps.length < maxSteps) { <button type="button" class="btn btn-small justify-self-start" (click)="rule.steps.push(newStep())"><mat-icon>add</mat-icon>{{ 'Add a step' | t }}</button> }
            </div>
          }
          @if (list.length < maxRules) { <button type="button" class="btn btn-small mt-3" (click)="addRule()" data-testid="rule-add"><mat-icon>add</mat-icon>{{ 'Add a rule for higher amounts' | t }}</button> }
        </section>

        <section class="card p-4 sm:p-5">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Personal limits (optional)' | t }}</h3>
          <p class="hint m-0">{{ 'The highest amount a person may approve, and for which locations. Empty: no limit of their own. Owners have none.' | t }}</p>
          <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm">
            @for (person of people(); track person.uid; let index = $index) {
              @if (person.rank < 5) {
                <li class="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-[1fr_12rem]">
                  <span class="self-center"><strong>{{ person.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ (person.rank === 4 ? 'Administrator' : 'Manager') | t }}</span></span>
                  <label class="field">{{ 'Up to ({currency})' | t: { currency: currency } }}<input type="number" min="0" step="any" [name]="'limit' + index" [(ngModel)]="person.limit" data-testid="person-limit" /></label>
                  @if (inventory.locations().length > 1) {
                    <details class="sm:col-span-2"><summary class="cursor-pointer text-xs font-semibold text-brand">{{ person.storeIds.length ? ('Only for {count} locations' | t: { count: person.storeIds.length }) : ('For all locations' | t) }}</summary>
                      <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1">@for (place of inventory.locations(); track place.id) { <label class="inline-flex items-center gap-1.5"><input type="checkbox" [checked]="person.storeIds.includes(place.id)" (change)="togglePlace(person, place.id)" />{{ place.name }}</label> }</div>
                    </details>
                  }
                </li>
              }
            }
          </ul>
        </section>

        <section class="card p-4 sm:p-5">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Exchange rates' | t }}</h3>
          <p class="hint m-0">{{ 'Used only to choose the rule for a request in another currency. Without a rate, such a request cannot be sent.' | t }}</p>
          <div class="mt-2 grid grid-cols-2 gap-3 sm:max-w-md">
            @for (code of others; track code) { <label class="field"><span translate="no">1 {{ code }} = … {{ currency }}</span><input type="number" min="0" step="any" [name]="'rate' + code" [(ngModel)]="rates[code]" /></label> }
          </div>
        </section>

        <section class="card p-4 sm:p-5">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Supplier invoices' | t }}</h3>
          <label class="field mt-2 sm:max-w-xs">{{ 'Accepted price difference (%)' | t }}<input type="number" min="0" max="20" step="any" name="tolerance" [(ngModel)]="tolerance" data-testid="tolerance" /><span class="hint">{{ 'An invoice whose prices are higher than the order by more than this does not match.' | t }}</span></label>
        </section>

        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()" data-testid="approvals-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
      </form>
    } @else if (error()) {
      <p class="error mt-3" role="alert">{{ error() }}</p>
    } @else {
      <div class="mt-4 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ApprovalRulesComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly roles: StepRole[] = ['manager', 'admin', 'owner', 'people'];
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly maxRules = MAX_RULES;
  protected readonly maxSteps = MAX_STEPS;
  protected readonly currency = this.inventory.settings()?.currency ?? 'XAF';
  protected readonly others = CURRENCIES.filter((code) => code !== this.currency);
  protected readonly people = signal<Limit[]>([]);
  protected readonly rules = signal<Approvals['rules'] | null>(null);
  protected readonly stale = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected rates: Record<string, number | null> = {};
  protected tolerance: number | null = DEFAULT_TOLERANCE;

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [saved, { people }] = await Promise.all([this.purchases.approvals(), this.inventory.call<{ people: Approver[] }>('approvers')]);
      this.stale.set(Boolean(saved && saved.currency !== this.currency));
      this.use(saved ?? defaultApprovals(this.currency), people);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  /** Copies to edit: nothing changes until Save. */
  private use(approvals: Approvals, people: Approver[]): void {
    const { rules, people: limits, rates, tolerance } = structuredClone(approvals);
    this.people.set(people.map((person) => ({ ...person, limit: limits[person.uid]?.limit ?? null, storeIds: limits[person.uid]?.storeIds ?? [] })));
    // After a change of currency the old rates mean nothing.
    this.rates = this.stale() ? {} : rates;
    this.tolerance = tolerance ?? DEFAULT_TOLERANCE;
    this.rules.set(rules);
  }

  protected newStep(): Step {
    return { role: 'admin', people: [], all: false };
  }
  protected addRule(): void {
    this.rules.update((list) => [...list!, { from: (list!.at(-1)?.from || 50_000) * 2, to: null, steps: [this.newStep()] }]);
  }
  protected setRole(step: Step, role: StepRole): void {
    step.role = role;
    step.people = [];
    step.all = false;
  }
  protected has(step: Step, person: Approver): boolean {
    return step.people.some((item) => item.uid === person.uid);
  }
  protected toggle(step: Step, person: Approver): void {
    step.people = this.has(step, person) ? step.people.filter((item) => item.uid !== person.uid) : [...step.people, { uid: person.uid, name: person.name }];
  }
  protected togglePlace(person: Limit, storeId: string): void {
    person.storeIds = person.storeIds.includes(storeId) ? person.storeIds.filter((item) => item !== storeId) : [...person.storeIds, storeId];
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const people = Object.fromEntries(this.people().map(({ uid, limit, storeIds }) => [uid, { limit, storeIds }]));
      const { approvals } = await this.inventory.call<{ approvals: Approvals }>('saveApprovals', { approvals: { rules: this.rules(), people, rates: this.rates, tolerance: this.tolerance } });
      this.stale.set(false);
      this.use(approvals, this.people());
      this.toast.success(this.i18n.t('Saved.'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
