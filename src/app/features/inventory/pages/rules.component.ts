import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  ACTION_TYPES,
  CI_CLASSES,
  CLASS_LABELS,
  CURRENCIES,
  CiClass,
  CustomField,
  END_KINDS,
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  InventorySettings,
  ItemType,
  KIND_LABELS,
  LOCATION_KINDS,
  LOCATION_LABELS,
  RelationshipType,
  StoreLocation,
} from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { LAYOUTS } from '../labels/label-drawing';
import { AutomationRulesComponent } from '../care/automation-rules.component';
import { ReminderSwitchesComponent } from '../care/reminder-switches.component';
import { ApprovalRulesComponent } from '../purchasing/approval-rules.component';
import { DeskRulesComponent } from '../service-desk/desk-rules.component';

type Section = 'locations' | 'types' | 'relationships' | 'tags' | 'groups' | 'approvals' | 'reminders' | 'automation' | 'desk';

/** Rules (design 5.12), for owners and administrators: locations, item types, relationship types, tags and labels, teams and projects, approvals. */
@Component({
  selector: 'app-inventory-rules',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, TranslatePipe, ApprovalRulesComponent, AutomationRulesComponent, DeskRulesComponent, ReminderSwitchesComponent],
  template: `
    @if (!inventory.isAdmin()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only owners and administrators can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <div class="flex flex-wrap gap-2" role="tablist">
        @for (item of sections; track item.id) {
          <button type="button" role="tab" class="btn btn-small" [class.btn-main]="section() === item.id" [attr.aria-selected]="section() === item.id" (click)="open(item.id)" [attr.data-testid]="'rules-' + item.id">{{ item.label | t }}</button>
        }
      </div>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }

      @switch (section()) {
        @case ('locations') {
          <section class="card mt-4 p-4 sm:p-5">
            <div class="flex flex-wrap items-center gap-2">
              <p class="m-0 flex-1 text-sm text-slate-600">{{ 'Offices, stores and warehouses. If you use Zebron POS, its stores are the same list.' | t }}</p>
              <button type="button" class="btn btn-small" (click)="editLocation(null)" data-testid="location-add"><mat-icon>add</mat-icon>{{ 'Add a location' | t }}</button>
            </div>
            @if (location(); as l) {
              <form class="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3" (ngSubmit)="saveLocation()">
                <label class="field">{{ 'Name' | t }}<input name="name" [(ngModel)]="l.name" maxlength="80" required data-testid="location-name" /></label>
                <label class="field">{{ 'Kind of location' | t }}
                  <select name="kind" [(ngModel)]="l.kind">@for (kind of kinds; track kind) { <option [value]="kind">{{ kindLabels[kind] | t }}</option> }</select>
                </label>
                <label class="field">{{ 'Address (optional)' | t }}<input name="address" [(ngModel)]="l.address" maxlength="200" /></label>
                <label class="field">{{ 'Verify every (months)' | t }}<input name="verify" type="number" min="1" max="120" step="1" [(ngModel)]="l.verifyEveryMonths" data-testid="location-verify" />
                  <span class="hint">{{ 'Optional: a reminder to scan everything here.' | t }}</span>
                </label>
                <div class="flex gap-2 sm:col-span-3">
                  <button type="submit" class="btn btn-small btn-main" [disabled]="busy()" data-testid="location-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
                  <button type="button" class="btn btn-small" (click)="location.set(null)">{{ 'Cancel' | t }}</button>
                </div>
              </form>
            }
            <ul class="m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm">
              @for (item of inventory.locations(); track item.id) {
                <li class="flex items-center gap-2 py-2">
                  <span class="min-w-0 flex-1"><strong>{{ item.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ kindLabels[item.kind] | t }}@if (item.address) { · {{ item.address }} } · {{ (item.count === 1 ? '1 item' : '{count} items') | t: { count: item.count } }}@if (item.nextVerifyAt) { · {{ 'Next verification {date}' | t: { date: (item.nextVerifyAt | date: 'mediumDate') || '' } }} }</span></span>
                  <button type="button" class="btn btn-small" (click)="editLocation(item)">{{ 'Edit' | t }}</button>
                </li>
              } @empty { <li class="py-4 text-slate-500">{{ 'No locations yet.' | t }}</li> }
            </ul>
          </section>
        }

        @case ('types') {
          <section class="card mt-4 p-4 sm:p-5">
            <div class="flex flex-wrap items-center gap-2">
              <p class="m-0 flex-1 text-sm text-slate-600">{{ 'What kinds of items you keep, the letters of their tags and the extra fields you want.' | t }}</p>
              <button type="button" class="btn btn-small" (click)="editType(null)" data-testid="type-add"><mat-icon>add</mat-icon>{{ 'Add a type' | t }}</button>
            </div>
            @if (type(); as ty) {
              <form class="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3" (ngSubmit)="saveType()" data-testid="type-form">
                <label class="field">{{ 'Name in English' | t }}<input name="en" [(ngModel)]="ty.name.en" maxlength="60" data-testid="type-name" /></label>
                <label class="field">{{ 'Name in French' | t }}<input name="fr" [(ngModel)]="ty.name.fr" maxlength="60" /></label>
                <label class="field">{{ 'Kind' | t }}
                  <select name="class" [(ngModel)]="ty.class" [disabled]="!!ty.id">@for (item of classes; track item) { <option [value]="item">{{ classLabels[item] | t }}</option> }</select>
                </label>
                @if (ty.class === 'equipment') {
                  <label class="field">{{ 'Tag letters (2 to 4)' | t }}<input name="prefix" [(ngModel)]="ty.tagPrefix" maxlength="4" class="uppercase" data-testid="type-prefix" /></label>
                  <label class="field">{{ 'Useful life in years' | t }}<input name="life" type="number" min="1" max="50" step="any" [(ngModel)]="ty.lifeYears" /></label>
                  <label class="field">{{ 'Value left at the end (%)' | t }}<input name="residual" type="number" min="0" max="100" step="any" [(ngModel)]="ty.residualPct" /></label>
                }
                <div class="grid gap-2 sm:col-span-3">
                  <p class="m-0 text-[0.8125rem] font-semibold">{{ 'Extra fields (up to 20)' | t }}</p>
                  @for (field of ty.fields; track $index) {
                    <div class="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[1fr_1fr_10rem_auto_auto] sm:items-center">
                      <input class="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" [name]="'fe' + $index" [(ngModel)]="field.label.en" [placeholder]="'Name in English' | t" [attr.aria-label]="'Name in English' | t" maxlength="60" />
                      <input class="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" [name]="'ff' + $index" [(ngModel)]="field.label.fr" [placeholder]="'Name in French' | t" [attr.aria-label]="'Name in French' | t" maxlength="60" />
                      <select class="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm" [name]="'ft' + $index" [(ngModel)]="field.type" [attr.aria-label]="'Kind of field' | t">@for (item of fieldTypes; track item) { <option [value]="item">{{ fieldLabels[item] | t }}</option> }</select>
                      <label class="flex items-center gap-1 text-xs"><input type="checkbox" [name]="'fr' + $index" [(ngModel)]="field.required" />{{ 'Required' | t }}</label>
                      <button type="button" class="justify-self-start text-red-700" (click)="ty.fields.splice($index, 1)" [attr.aria-label]="'Remove this field' | t"><mat-icon>delete</mat-icon></button>
                      @if (field.type === 'list') {
                        <input class="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm sm:col-span-5" [name]="'fo' + $index" [ngModel]="field.options.join(', ')" (ngModelChange)="field.options = split($event)" [ngModelOptions]="{ updateOn: 'blur' }" [placeholder]="'Choices, separated by commas' | t" [attr.aria-label]="'Choices, separated by commas' | t" />
                      }
                    </div>
                  }
                  @if (ty.fields.length < 20) { <button type="button" class="btn btn-small justify-self-start" (click)="addField(ty)" data-testid="type-field-add"><mat-icon>add</mat-icon>{{ 'Add a field' | t }}</button> }
                </div>
                <label class="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="active" [(ngModel)]="ty.active" />{{ 'Can be chosen for new items' | t }}</label>
                <div class="flex gap-2 sm:col-span-3">
                  <button type="submit" class="btn btn-small btn-main" [disabled]="busy()" data-testid="type-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
                  <button type="button" class="btn btn-small" (click)="type.set(null)">{{ 'Cancel' | t }}</button>
                </div>
              </form>
            }
            <ul class="m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm">
              @for (item of inventory.types(); track item.id) {
                <li class="flex items-center gap-2 py-2" [class.opacity-60]="!item.active">
                  <span class="min-w-0 flex-1"><strong>{{ inventory.label(item.name) }}</strong>&ngsp;
                    <span class="text-xs text-slate-500">{{ classLabels[item.class] | t }}@if (item.tagPrefix) { · {{ item.tagPrefix }} }@if (item.lifeYears) { · {{ '{years} years, {percent}% left' | t: { years: item.lifeYears, percent: item.residualPct ?? 0 } }} }@if (item.fields.length) { · {{ '{count} extra fields' | t: { count: item.fields.length } }} }@if (!item.active) { · {{ 'Switched off' | t }} }</span>
                  </span>
                  <button type="button" class="btn btn-small" (click)="editType(item)">{{ 'Edit' | t }}</button>
                </li>
              }
            </ul>
          </section>
        }

        @case ('relationships') {
          <section class="card mt-4 p-4 sm:p-5">
            <p class="m-0 text-sm text-slate-600">{{ 'The words used to link items, read in both directions. Switching one off keeps its existing links.' | t }}</p>
            <div class="mt-3 grid grid-cols-1 gap-3">
              @for (item of relationships(); track $index) {
                <div class="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-4" [class.opacity-60]="!item.active">
                  <label class="field">{{ 'English' | t }}<input [(ngModel)]="item.label.en" maxlength="60" /></label>
                  <label class="field">{{ 'French' | t }}<input [(ngModel)]="item.label.fr" maxlength="60" /></label>
                  <label class="field">{{ 'English, the other way' | t }}<input [(ngModel)]="item.reverseLabel.en" maxlength="60" /></label>
                  <label class="field">{{ 'French, the other way' | t }}<input [(ngModel)]="item.reverseLabel.fr" maxlength="60" /></label>
                  @if (!item.system) {
                    <fieldset class="m-0 border-0 p-0 text-xs sm:col-span-2"><legend class="p-0 font-semibold">{{ 'From' | t }}</legend>
                      @for (kind of classes; track kind) { <label class="mr-3 inline-flex items-center gap-1"><input type="checkbox" [checked]="item.from.includes(kind)" (change)="toggleKind(item.from, kind)" />{{ classLabels[kind] | t }}</label> }
                    </fieldset>
                    <fieldset class="m-0 border-0 p-0 text-xs sm:col-span-2"><legend class="p-0 font-semibold">{{ 'To' | t }}</legend>
                      @for (kind of ends; track kind) { <label class="mr-3 inline-flex items-center gap-1"><input type="checkbox" [checked]="item.to.includes(kind)" (change)="toggleKind(item.to, kind)" />{{ endLabels[kind] | t }}</label> }
                    </fieldset>
                    <label class="field sm:col-span-2">{{ 'When one end fails' | t }}
                      <select [(ngModel)]="item.impact"><option value="none">{{ 'Nothing else is affected' | t }}</option><option value="from">{{ 'The first item is affected' | t }}</option><option value="to">{{ 'The second item is affected' | t }}</option></select>
                    </label>
                    <label class="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" [(ngModel)]="item.loopCheck" />{{ 'Warn about loops' | t }}</label>
                  }
                  @if (!fixed.includes(item.id)) {
                    <label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="item.active" />{{ 'On' | t }}</label>
                  }
                </div>
              }
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              @if (relationships().length < 30) { <button type="button" class="btn btn-small" (click)="addRelationshipType()"><mat-icon>add</mat-icon>{{ 'Add a relationship type' | t }}</button> }
              <button type="button" class="btn btn-small btn-main" (click)="saveRelationships()" [disabled]="busy()" data-testid="relationships-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            </div>
          </section>
        }

        @case ('tags') {
          @if (settings(); as s) {
            <form class="card mt-4 grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="saveSettings()">
              <label class="field">{{ 'Letters at the start of your tags' | t }}<input name="prefix" [(ngModel)]="s.tagPrefix" maxlength="4" class="uppercase" /><span class="hint">{{ 'A change applies to new tags only.' | t }}</span></label>
              <label class="field">{{ 'Currency' | t }}<select name="currency" [(ngModel)]="s.currency">@for (item of currencies; track item) { <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA (XAF)' : item }}</option> }</select></label>
              <label class="field">{{ 'Usual paper' | t }}<select name="layout" [(ngModel)]="s.label.layout">@for (item of layouts; track item.id) { <option [value]="item.id">{{ item.name | t }}</option> }</select></label>
              <fieldset class="m-0 grid gap-2 border-0 p-0 text-sm">
                <legend class="mb-1 p-0 text-[0.8125rem] font-semibold">{{ 'Show on the label' | t }}</legend>
                <label class="flex items-center gap-2"><input type="checkbox" name="n" [(ngModel)]="s.label.name" />{{ 'Item name' | t }}</label>
                <label class="flex items-center gap-2"><input type="checkbox" name="s" [(ngModel)]="s.label.serial" />{{ 'Serial number' | t }}</label>
                <label class="flex items-center gap-2"><input type="checkbox" name="b" [(ngModel)]="s.label.barcode" />{{ 'Barcode for handheld scanners' | t }}</label>
                <label class="flex items-center gap-2"><input type="checkbox" name="l" [(ngModel)]="s.label.logo" />{{ 'Logo of the organization (A4 labels)' | t }}</label>
              </fieldset>
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            </form>
          }
        }

        @case ('approvals') {
          <app-approval-rules />
        }

        @case ('automation') { <app-automation-rules /> }
        @case ('desk') { <app-desk-rules /> }
        @case ('reminders') {
          <app-reminder-switches />
        }

        @case ('groups') {
          @if (settings(); as s) {
            <form class="card mt-4 grid grid-cols-1 gap-5 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="saveSettings()">
              @for (list of [{ title: 'Teams', items: s.teams }, { title: 'Projects', items: s.projects }]; track list.title) {
                <div class="grid grid-cols-1 content-start gap-2">
                  <h3 class="m-0 text-sm font-semibold text-navy">{{ list.title | t }}</h3>
                  @for (item of list.items; track $index) {
                    <div class="flex gap-2">
                      <input class="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm" [name]="list.title + $index" [(ngModel)]="item.name" maxlength="80" [attr.aria-label]="'Name' | t" />
                      <button type="button" class="text-red-700" (click)="list.items.splice($index, 1)" [attr.aria-label]="'Remove' | t"><mat-icon>delete</mat-icon></button>
                    </div>
                  }
                  @if (list.items.length < 50) { <button type="button" class="btn btn-small justify-self-start" (click)="list.items.push({ id: '', name: '' })"><mat-icon>add</mat-icon>{{ 'Add' | t }}</button> }
                </div>
              }
              <p class="hint m-0 sm:col-span-2">{{ 'Equipment can be given to a team or a project as well as to a person.' | t }}</p>
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            </form>
          }
        }
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class RulesComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly sections: { id: Section; label: string }[] = [
    { id: 'locations', label: 'Locations' },
    { id: 'types', label: 'Item types' },
    { id: 'relationships', label: 'Relationship types' },
    { id: 'tags', label: 'Tags and labels' },
    { id: 'groups', label: 'Teams and projects' },
    { id: 'approvals', label: 'Approvals' },
    { id: 'reminders', label: 'Reminders' },
    { id: 'automation', label: 'Automatic rules' },
    { id: 'desk', label: 'Help desk' },
  ];
  protected readonly classes = CI_CLASSES;
  protected readonly classLabels = CLASS_LABELS;
  protected readonly ends = END_KINDS;
  protected readonly endLabels = KIND_LABELS;
  protected readonly kinds = LOCATION_KINDS;
  protected readonly kindLabels = LOCATION_LABELS;
  protected readonly fieldTypes = FIELD_TYPES;
  protected readonly fieldLabels = FIELD_TYPE_LABELS;
  protected readonly currencies = CURRENCIES;
  protected readonly layouts = Object.values(LAYOUTS);
  protected readonly fixed = ACTION_TYPES;

  private readonly asked = inject(ActivatedRoute).snapshot.queryParamMap.get('section');
  protected readonly section = signal<Section>(this.sections.find((item) => item.id === this.asked)?.id ?? 'locations');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly location = signal<Omit<StoreLocation, 'count' | 'nextVerifyAt'> | null>(null);
  protected readonly type = signal<ItemType | null>(null);
  protected readonly relationships = signal<RelationshipType[]>([]);
  protected readonly settings = signal<InventorySettings | null>(null);

  constructor() {
    if (this.inventory.isAdmin()) this.inventory.loadLists().catch((error) => this.error.set(this.inventory.explain(error)));
  }

  protected open(section: Section): void {
    this.section.set(section);
    this.error.set('');
    this.location.set(null);
    this.type.set(null);
    // Edited copies: nothing changes until Save.
    this.settings.set(structuredClone(this.inventory.settings()));
    if (section === 'relationships') {
      this.inventory.loadRelationshipTypes().then(
        () => this.relationships.set(structuredClone(this.inventory.relationshipTypes())),
        (error) => this.error.set(this.inventory.explain(error)),
      );
    }
  }

  protected split(text: string): string[] {
    return text
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  protected toggleKind(list: string[], kind: string): void {
    const index = list.indexOf(kind);
    if (index < 0) list.push(kind);
    else list.splice(index, 1);
  }

  protected editLocation(item: StoreLocation | null): void {
    this.location.set(item ? { id: item.id, name: item.name, kind: item.kind, address: item.address, verifyEveryMonths: item.verifyEveryMonths } : { id: '', name: '', kind: 'office', address: '', verifyEveryMonths: null });
  }

  protected editType(item: ItemType | null): void {
    this.type.set(item ? structuredClone(item) : { id: '', name: { en: '', fr: '' }, class: 'equipment' as CiClass, tagPrefix: '', fields: [], lifeYears: null, residualPct: null, active: true });
  }

  protected addField(type: ItemType): void {
    type.fields.push({ key: '', label: { en: '', fr: '' }, type: 'text', options: [], required: false } as CustomField);
  }

  protected addRelationshipType(): void {
    this.relationships.update((list) => [...list, { id: '', label: { en: '', fr: '' }, reverseLabel: { en: '', fr: '' }, from: [], to: [], impact: 'none', loopCheck: false, active: true, system: false }]);
  }

  private async save(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      this.toast.success(this.i18n.t('Saved.'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected saveLocation(): Promise<void> {
    return this.save(async () => {
      const { id, ...values } = this.location()!;
      await this.inventory.call('saveLocation', { ...values, ...(id ? { storeId: id } : {}) });
      this.location.set(null);
      await this.inventory.loadLists(true);
    });
  }

  protected saveType(): Promise<void> {
    return this.save(async () => {
      const { id, ...type } = this.type()!;
      await this.inventory.call('saveType', { type, ...(id ? { typeId: id } : {}) });
      this.type.set(null);
      await this.inventory.loadLists(true);
    });
  }

  protected saveRelationships(): Promise<void> {
    return this.save(async () => {
      await this.inventory.saveRelationshipTypes(this.relationships());
      this.relationships.set(structuredClone(this.inventory.relationshipTypes()));
    });
  }

  protected saveSettings(): Promise<void> {
    return this.save(async () => {
      await this.inventory.saveSettings(this.settings()!);
      this.settings.set(structuredClone(this.inventory.settings()));
    });
  }
}
