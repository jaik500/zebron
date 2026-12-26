import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { doc, getDoc } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CI_CLASSES, CLASS_LABELS, STATUSES, STATUS_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import {
  ACTION_LABELS,
  ActionName,
  AutoRule,
  CONDITION_LABELS,
  Condition,
  EVENTS,
  EVENT_LABELS,
  Field,
  MAX_ACTIONS,
  MAX_AUTO_RULES,
  MAX_CONDITIONS,
  MORNING_EVENTS,
  NUMBER_FIELDS,
  OP_LABELS,
  Op,
  RunLog,
  RuleAction,
  changeEvent,
  newAction,
  newRule,
  openRule,
} from './automation-model';

/** Rules, Automatic rules (design 12): when something happens, if …, then tell people or prepare a draft. */
@Component({
  selector: 'app-automation-rules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, TranslatePipe],
  template: `
    <section class="card mt-4 p-4 sm:p-5">
      <p class="m-0 text-sm text-slate-600">{{ 'Zebron does these things by itself. A rule only tells people in Zebron or prepares a draft: it never orders, approves or changes an item, and never sends an email or SMS.' | t }}</p>
      @if (rules(); as list) {
        <ul class="m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="automation-rules">
          @for (rule of list; track rule.id; let index = $index) {
            <li class="flex items-center gap-3 py-2.5">
              <input type="checkbox" class="h-4 w-4 shrink-0" [checked]="rule.active" [disabled]="busy()" (change)="toggle(index)" [attr.aria-label]="'On' | t" />
              <span class="min-w-0 flex-1" [class.opacity-60]="!rule.active"><strong class="break-words">{{ rule.name || (eventLabels[rule.when] | t) }}</strong><span class="block text-xs text-slate-500">{{ describe(rule) }}</span></span>
              <button type="button" class="btn btn-small" (click)="edit(index)" data-testid="automation-edit">{{ 'Edit' | t }}</button>
            </li>
          } @empty { <li class="py-4 text-slate-500">{{ 'No automatic rules.' | t }}</li> }
        </ul>
        @if (list.length < maxRules && !form()) { <button type="button" class="btn btn-small mt-2" (click)="edit(-1)" data-testid="automation-add"><mat-icon>add</mat-icon>{{ 'Add an automatic rule' | t }}</button> }
      } @else if (!error()) {
        <div class="mt-3 h-24 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
      }

      @if (form(); as rule) {
        <form class="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-3" (ngSubmit)="save()" data-testid="automation-form">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label class="field">{{ 'When' | t }}
              <select name="when" [ngModel]="rule.when" (ngModelChange)="setEvent($event)" data-testid="automation-when">
                <optgroup [label]="'Noticed at once' | t">@for (when of now; track when) { <option [value]="when">{{ eventLabels[when] | t }}</option> }</optgroup>
                <optgroup [label]="'Noticed every morning' | t">@for (when of morning; track when) { <option [value]="when">{{ eventLabels[when] | t }}</option> }</optgroup>
              </select>
              @if (morning.includes(rule.when)) { <span class="hint">{{ 'Works only while the same reminder is on, under Rules, Reminders.' | t }}</span> }
            </label>
            <label class="field">{{ 'Name (optional)' | t }}<input name="name" maxlength="80" [(ngModel)]="rule.name" /></label>
          </div>

          @if (events[rule.when].fields.length) {
            <div class="grid grid-cols-1 gap-2">
              <span class="text-sm font-semibold text-navy">{{ 'Only if (all of these)' | t }}</span>
              @for (condition of rule.if; track $index; let at = $index) {
                <div class="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1fr_9rem_1fr_auto]">
                  <select class="input" [name]="'field' + at" [ngModel]="condition.field" (ngModelChange)="setField(condition, $event)" [attr.aria-label]="'Condition' | t">@for (field of events[rule.when].fields; track field) { <option [value]="field">{{ conditionLabels[field] | t }}</option> }</select>
                  <button type="button" class="text-red-700 sm:order-last" (click)="rule.if.splice(at, 1)" [attr.aria-label]="'Remove this condition' | t"><mat-icon>delete</mat-icon></button>
                  <select class="input" [name]="'op' + at" [(ngModel)]="condition.op" [attr.aria-label]="'Comparison' | t">@for (op of ops(condition.field); track op) { <option [value]="op">{{ opLabels[op] | t }}</option> }</select>
                  @if (isNumber(condition.field)) {
                    <input class="input col-span-2 sm:col-span-1" type="number" min="0" step="any" [name]="'value' + at" [(ngModel)]="condition.value" [attr.aria-label]="'Value' | t" data-testid="automation-value" />
                  } @else {
                    <select class="input col-span-2 sm:col-span-1" [name]="'value' + at" [(ngModel)]="condition.value" [attr.aria-label]="'Value' | t" data-testid="automation-value"><option value="">{{ 'Choose…' | t }}</option>@for (choice of choices(condition.field); track choice.id) { <option [value]="choice.id">{{ choice.label }}</option> }</select>
                  }
                </div>
              }
              @if (rule.if.length < maxConditions) { <button type="button" class="btn btn-small justify-self-start" (click)="addCondition()" data-testid="automation-condition"><mat-icon>add</mat-icon>{{ 'Add a condition' | t }}</button> }
            </div>
          }

          <div class="grid grid-cols-1 gap-2">
            <span class="text-sm font-semibold text-navy">{{ 'Then' | t }}</span>
            @for (action of rule.then; track $index; let at = $index) {
              <div class="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2">
                <div class="flex items-center gap-2">
                  <select class="input min-w-0 flex-1" [name]="'action' + at" [ngModel]="action.action" (ngModelChange)="setAction(at, $event)" [attr.aria-label]="'Then' | t" data-testid="automation-action">@for (name of actions(rule.when); track name) { <option [value]="name">{{ actionLabels[name] | t }}</option> }</select>
                  @if (rule.then.length > 1) { <button type="button" class="text-red-700" (click)="rule.then.splice(at, 1)" [attr.aria-label]="'Remove' | t"><mat-icon>delete</mat-icon></button> }
                </div>
                @switch (action.action) {
                  @case ('notify') {
                    <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      @for (role of roles; track role.id) { <label class="inline-flex items-center gap-1.5"><input type="checkbox" [checked]="action.roles.includes(role.id)" (change)="toggleRole(action, role.id)" />{{ role.label | t }}</label> }
                      @if (events[rule.when].fields.includes('typeId')) { <label class="inline-flex items-center gap-1.5"><input type="checkbox" [name]="'responsible' + at" [(ngModel)]="action.responsible" />{{ 'The person responsible for the item' | t }}</label> }
                    </div>
                    @if (people().length) {
                      <details><summary class="cursor-pointer text-xs font-semibold text-brand">{{ 'Named people ({count})' | t: { count: action.people.length } }}</summary>
                        <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">@for (person of people(); track person.uid) { <label class="inline-flex items-center gap-1.5"><input type="checkbox" [checked]="has(action, person.uid)" (change)="togglePerson(action, person)" />{{ person.name }}</label> }</div>
                      </details>
                    }
                    <label class="field">{{ 'Message (optional)' | t }}<input [name]="'message' + at" maxlength="200" [(ngModel)]="action.message" /></label>
                  }
                  @case ('notify_dependents') { <p class="hint m-0">{{ 'Follows the links on the map. Give each service a person responsible, in its Edit form.' | t }}</p> }
                  @case ('draft_request') { <p class="hint m-0">{{ 'One draft for each location, in the name of the person who saves this rule. They check it and send it for approval. Products without a cost price are named in the reason.' | t }}</p> }
                }
              </div>
            }
            @if (rule.then.length < maxActions) { <button type="button" class="btn btn-small justify-self-start" (click)="rule.then.push(another())"><mat-icon>add</mat-icon>{{ 'Do something else too' | t }}</button> }
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="submit" class="btn btn-main btn-small" [disabled]="busy()" data-testid="automation-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <button type="button" class="btn btn-small" (click)="form.set(null)">{{ 'Cancel' | t }}</button>
            @if (at() >= 0) { <button type="button" class="btn btn-small btn-risk ml-auto" [disabled]="busy()" (click)="remove()" data-testid="automation-delete">{{ 'Delete this rule' | t }}</button> }
          </div>
        </form>
      }
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
    </section>

    @if (log(); as today) {
      <section class="card mt-4 p-4 sm:p-5">
        <h3 class="m-0 text-sm font-semibold text-navy">{{ 'What the rules did' | t }}</h3>
        @if (today.paused) { <p class="error mt-2">{{ 'The rules ran 500 times today and stopped until tomorrow. Check that none of them is too wide.' | t }} <span translate="no">(ZINV-AUT-002)</span></p> }
        <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="automation-log">
          @for (line of today.last; track $index) {
            <li class="flex flex-wrap gap-x-2 py-2"><span class="w-32 shrink-0 text-xs text-slate-500">{{ line.at | date: 'medium' }}</span><span class="min-w-0 flex-1 break-words">{{ eventLabels[line.when] | t }}: {{ line.name }}@if (line.count > 1) { {{ 'and {count} more' | t: { count: line.count - 1 } }} }</span>@if (line.result === 'failed') { <span class="text-xs text-red-700">{{ 'Not done' | t }}</span> }</li>
          } @empty { <li class="py-2 text-slate-500">{{ 'Nothing yet.' | t }}</li> }
        </ul>
      </section>
    }
  `,
  styles: [FIELD_STYLES, `.input { width: 100%; border: 1px solid #cbd5e1; border-radius: 0.6rem; padding: 0.5rem 0.65rem; font-size: 0.875rem; background: #fff; }`],
})
export class AutomationRulesComponent {
  private readonly inventory = inject(InventoryService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly events = EVENTS;
  protected readonly eventLabels = EVENT_LABELS;
  protected readonly conditionLabels = CONDITION_LABELS;
  protected readonly opLabels = OP_LABELS;
  protected readonly actionLabels = ACTION_LABELS;
  protected readonly morning = MORNING_EVENTS;
  protected readonly now = Object.keys(EVENTS).filter((when) => !MORNING_EVENTS.includes(when));
  protected readonly maxRules = MAX_AUTO_RULES;
  protected readonly maxConditions = MAX_CONDITIONS;
  protected readonly maxActions = MAX_ACTIONS;
  protected readonly roles = [
    { id: 'manager', label: 'Managers' },
    { id: 'admin', label: 'Administrators' },
    { id: 'owner', label: 'Owners' },
  ];

  protected readonly rules = signal<AutoRule[] | null>(null);
  protected readonly people = signal<{ uid: string; name: string }[]>([]);
  protected readonly log = signal<RunLog | null>(null);
  protected readonly form = signal<AutoRule | null>(null);
  protected readonly at = signal(-1);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  private readonly lists = computed<Record<string, { id: string; label: string }[]>>(() => ({
    class: CI_CLASSES.map((id) => ({ id, label: this.i18n.t(CLASS_LABELS[id]) })),
    typeId: this.inventory.types().map((type) => ({ id: type.id, label: this.inventory.label(type.name) })),
    storeId: this.inventory.locations().map((place) => ({ id: place.id, label: place.name })),
    status: [...new Set(Object.values(STATUSES).flat())].map((id) => ({ id, label: this.i18n.t(STATUS_LABELS[id] ?? id) })),
    relType: this.inventory.relationshipTypes().map((type) => ({ id: type.id, label: this.inventory.label(type.label) })),
  }));

  constructor() {
    void this.load();
    this.inventory.loadLists().catch(() => undefined);
    this.inventory.loadRelationshipTypes().catch(() => undefined);
  }

  private async load(): Promise<void> {
    try {
      const [{ rules, people }, log] = await Promise.all([
        this.inventory.call<{ rules: AutoRule[]; people: { uid: string; name: string }[] }>('automation'),
        getDoc(doc(this.inventory.database(), 'tenants', this.inventory.organizationId(), 'daily', 'automation')),
      ]);
      this.rules.set(rules);
      this.people.set(people);
      const today = new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
      this.log.set({ day: log.get('day') ?? '', runs: log.get('runs') ?? 0, paused: log.get('paused') === true && log.get('day') === today, last: log.get('last') ?? [] });
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected choices(field: Field): { id: string; label: string }[] {
    return this.lists()[field] ?? [];
  }
  protected isNumber(field: Field): boolean {
    return NUMBER_FIELDS.includes(field);
  }
  protected ops(field: Field): Op[] {
    return this.isNumber(field) ? ['above', 'below'] : ['is', 'is_not'];
  }
  protected actions(when: string): ActionName[] {
    return ['notify', ...EVENTS[when].extra];
  }

  protected describe(rule: AutoRule): string {
    const conditions = rule.if.map(({ field, op, value }) => `${this.i18n.t(CONDITION_LABELS[field])} ${this.i18n.t(OP_LABELS[op])} ${this.isNumber(field) ? value : (this.choices(field).find((item) => item.id === value)?.label ?? value)}`);
    const actions = rule.then.map((item) => this.i18n.t(ACTION_LABELS[item.action]));
    return `${[this.i18n.t(EVENT_LABELS[rule.when]), ...conditions].join(' · ')} → ${actions.join(', ')}`;
  }

  // ---------------------------------------------------------- the form

  protected edit(index: number): void {
    this.at.set(index);
    this.error.set('');
    this.form.set(index < 0 ? newRule() : openRule(this.rules()![index]));
  }
  protected setEvent(when: string): void {
    this.form.update((rule) => changeEvent(rule!, when));
  }
  protected addCondition(): void {
    const field = EVENTS[this.form()!.when].fields[0];
    const condition: Condition = { field, op: this.ops(field)[0], value: '' };
    this.form()!.if.push(condition);
  }
  protected setField(condition: Condition, field: Field): void {
    condition.field = field;
    condition.op = this.ops(field)[0];
    condition.value = this.isNumber(field) ? 0 : '';
  }
  protected another(): RuleAction {
    return newAction();
  }
  protected setAction(at: number, action: ActionName): void {
    this.form()!.then[at] = newAction(action);
  }
  protected toggleRole(action: RuleAction, role: string): void {
    action.roles = action.roles.includes(role) ? action.roles.filter((item) => item !== role) : [...action.roles, role];
  }
  protected has(action: RuleAction, uid: string): boolean {
    return action.people.some((person) => person.uid === uid);
  }
  protected togglePerson(action: RuleAction, person: { uid: string; name: string }): void {
    action.people = this.has(action, person.uid) ? action.people.filter((item) => item.uid !== person.uid) : [...action.people, person];
  }

  protected toggle(index: number): void {
    void this.send(this.rules()!.map((rule, at) => (at === index ? { ...rule, active: !rule.active } : rule)));
  }
  protected save(): void {
    const rule = this.form()!;
    void this.send(this.at() < 0 ? [...this.rules()!, rule] : this.rules()!.map((item, at) => (at === this.at() ? rule : item)));
  }
  protected remove(): void {
    void this.send(this.rules()!.filter((_, at) => at !== this.at()));
  }

  private async send(rules: AutoRule[]): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const saved = await this.inventory.call<{ rules: AutoRule[] }>('saveAutomation', { rules });
      this.rules.set(saved.rules);
      this.form.set(null);
      this.toast.success(this.i18n.t('Saved.'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      // The switch goes back to what is saved.
      this.rules.update((list) => list && [...list]);
    } finally {
      this.busy.set(false);
    }
  }
}
