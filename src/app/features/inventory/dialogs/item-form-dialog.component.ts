import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CURRENCIES, CatalogueItem, Ci, IMPORTANCE_LABELS } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, Person, requestId } from '../inventory.service';

export interface ItemFormData {
  /** The item to change; without it, a new one. */
  ci?: Ci;
  /** Prefilled when adding: a catalogue entry, or the tag that was scanned. */
  from?: CatalogueItem;
  tag?: string;
}

/** What was added: its IDs and tags. */
export type ItemFormResult = { ciId: string; tag: string }[];

/** Add item and Edit: the fields follow the item's type and class. */
@Component({
  selector: 'app-item-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <form (ngSubmit)="submit()" class="flex max-h-[90vh] flex-col" data-testid="item-form">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <mat-icon class="!text-brand" aria-hidden="true">inventory_2</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold text-navy">{{ (data.ci ? 'Edit item' : 'Add item') | t }}</h2>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>

      <div class="grid grid-cols-1 min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5 sm:grid-cols-2">
        <label class="field">{{ 'Type' | t }}
          <select name="type" [ngModel]="typeId()" (ngModelChange)="typeId.set($event)" [disabled]="!!data.ci" required data-testid="item-type">
            <option value="">{{ 'Choose…' | t }}</option>
            @for (type of types(); track type.id) {
              <option [value]="type.id">{{ inventory.label(type.name) }}</option>
            }
          </select>
        </label>
        <label class="field">{{ 'Name' | t }}
          <input name="name" [(ngModel)]="v.name" maxlength="120" required [placeholder]="'For example HP ProBook 450' | t" data-testid="item-name" />
        </label>

        @if (type(); as current) {
          @if (current.class === 'equipment') {
            @if (!data.ci) {
              <label class="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="several" [ngModel]="several()" (ngModelChange)="several.set($event)" />{{ 'Add several of the same (one serial number per line)' | t }}
              </label>
            }
            @if (several()) {
              <label class="field sm:col-span-2">{{ 'Serial numbers, one per line (up to 50)' | t }}
                <textarea name="serials" rows="4" [(ngModel)]="serials"></textarea>
              </label>
            } @else {
              <label class="field">{{ 'Serial number' | t }}<input name="serial" [(ngModel)]="v.serial" maxlength="80" data-testid="item-serial" /></label>
              @if (!data.ci) {
                <label class="field">{{ 'Tag already on the item (optional)' | t }}
                  <input name="tag" [(ngModel)]="tag" maxlength="32" autocapitalize="characters" />
                  <span class="hint">{{ 'Left empty, the item gets the next number, for example {tag}.' | t: { tag: exampleTag() } }}</span>
                </label>
              }
            }
          }
          @if (!data.ci && (current.class === 'equipment' || current.class === 'network')) {
            <label class="field">{{ 'Location' | t }}
              <select name="store" [(ngModel)]="storeId" data-testid="item-store">
                @if (current.class === 'network') {
                  <option value="">{{ 'None' | t }}</option>
                }
                @for (item of inventory.locations(); track item.id) {
                  <option [value]="item.id">{{ item.name }}</option>
                }
              </select>
              @if (!inventory.locations().length) {
                <span class="hint">{{ 'Add a location first, under Rules.' | t }}</span>
              }
            </label>
          }

          @switch (current.class) {
            @case ('software') {
              <label class="field">{{ 'Vendor' | t }}<input name="vendor" [(ngModel)]="v.vendor" maxlength="120" /></label>
              <label class="field">{{ 'Version' | t }}<input name="version" [(ngModel)]="v.version" maxlength="60" /></label>
            }
            @case ('licence') {
              <label class="field">{{ 'Vendor' | t }}<input name="vendor" [(ngModel)]="v.vendor" maxlength="120" /></label>
              <label class="field">{{ 'Seats' | t }}<input name="seats" type="number" min="0" [(ngModel)]="v.seats" /></label>
              <label class="field">{{ 'Last 4 characters of the key' | t }}
                <input name="key" [(ngModel)]="v.keyLast4" maxlength="4" autocomplete="off" />
                <span class="hint">{{ 'Never write the whole key here. Keep it in a password manager.' | t }}</span>
              </label>
            }
            @case ('service') {
              <label class="field">{{ 'Importance' | t }}
                <select name="importance" [(ngModel)]="v.importance">
                  @for (level of ['low', 'normal', 'high']; track level) {
                    <option [value]="level">{{ importanceLabels[level] | t }}</option>
                  }
                </select>
              </label>
              <label class="field">{{ 'Hours when it must work' | t }}<input name="hours" [(ngModel)]="v.hours" maxlength="120" [placeholder]="'For example Monday to Saturday, 8:00 to 20:00' | t" /></label>
            }
            @case ('network') {
              <label class="field">{{ 'Internet provider' | t }}<input name="provider" [(ngModel)]="v.provider" maxlength="120" /></label>
              <label class="field">{{ 'Line or contract number' | t }}<input name="reference" [(ngModel)]="v.reference" maxlength="80" /></label>
            }
            @case ('contract') {
              <label class="field">{{ 'Reference' | t }}<input name="reference" [(ngModel)]="v.reference" maxlength="80" /></label>
            }
          }
          @if (current.class !== 'equipment') {
            <label class="field">{{ 'Person responsible' | t }}
              <select name="owner" [(ngModel)]="ownerId" data-testid="item-owner">
                <option value="">{{ 'Nobody' | t }}</option>
                @for (person of people(); track person.id) { <option [value]="person.id">{{ person.name }}</option> }
              </select>
              <span class="hint">{{ 'Told when something it needs goes to repair or stops working.' | t }}</span>
            </label>
          }
          @if (current.class === 'licence' || current.class === 'contract') {
            <label class="field">{{ 'Starts' | t }}<input name="start" type="date" [(ngModel)]="v.startDate" /></label>
            <label class="field">{{ 'Ends' | t }}<input name="end" type="date" [(ngModel)]="v.endDate" /></label>
          }

          <label class="field">{{ 'Cost' | t }}
            <span class="flex gap-2">
              <input name="cost" type="number" min="0" step="any" [(ngModel)]="v.cost" data-testid="item-cost" />
              <select name="currency" [(ngModel)]="v.currency" class="!w-28" [attr.aria-label]="'Currency' | t">
                @for (item of currencies; track item) {
                  <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA' : item }}</option>
                }
              </select>
            </span>
          </label>
          <label class="field">{{ 'Supplier' | t }}<input name="supplier" [(ngModel)]="v.supplier" maxlength="120" /></label>

          @if (current.class === 'equipment') {
            <label class="field">{{ 'Bought on' | t }}<input name="bought" type="date" [(ngModel)]="v.purchasedAt" data-testid="item-bought" /></label>
            <label class="field">{{ 'Warranty ends' | t }}<input name="warranty" type="date" [(ngModel)]="v.warrantyEnd" /></label>
            <label class="field">{{ 'Insurance ends' | t }}<input name="insurance" type="date" [(ngModel)]="v.insuranceEnd" /></label>
            <label class="field">{{ 'Next service' | t }}<input name="service" type="date" [(ngModel)]="v.nextServiceAt" /></label>
            <label class="field">{{ 'Service every (months)' | t }}<input name="serviceEvery" type="number" min="1" max="120" step="1" [(ngModel)]="v.serviceEveryMonths" data-testid="item-service-every" />
              <span class="hint">{{ 'Leave it empty if there is no regular service.' | t }}</span>
            </label>
            <label class="field">{{ 'Useful life in years' | t }}<input name="life" type="number" min="1" max="50" step="any" [(ngModel)]="v.lifeYears" [placeholder]="current.lifeYears ? '' + current.lifeYears : ''" /></label>
            <label class="field">{{ 'Value left at the end (%)' | t }}<input name="residual" type="number" min="0" max="100" step="any" [(ngModel)]="v.residualPct" [placeholder]="current.residualPct !== null ? '' + current.residualPct : ''" /></label>
          }

          @for (field of current.fields; track field.key) {
            <label class="field">{{ inventory.label(field.label) }}{{ field.required ? ' *' : '' }}
              @switch (field.type) {
                @case ('list') {
                  <select [name]="'c_' + field.key" [(ngModel)]="custom[field.key]">
                    <option value=""></option>
                    @for (option of field.options; track option) {
                      <option [value]="option">{{ option }}</option>
                    }
                  </select>
                }
                @case ('yesno') {
                  <select [name]="'c_' + field.key" [(ngModel)]="custom[field.key]">
                    <option value=""></option>
                    <option value="true">{{ 'Yes' | t }}</option>
                    <option value="false">{{ 'No' | t }}</option>
                  </select>
                }
                @default {
                  <input [name]="'c_' + field.key" [type]="field.type" step="any" maxlength="300" [(ngModel)]="custom[field.key]" />
                }
              }
            </label>
          }

          <label class="field sm:col-span-2">{{ 'Notes' | t }}<textarea name="notes" rows="2" maxlength="1000" [(ngModel)]="v.notes"></textarea></label>
        }
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3">
        @if (error()) {
          <p class="error w-full" role="alert">{{ error() }}</p>
        }
        <span class="flex-1"></span>
        <button type="button" class="btn" (click)="ref.close()">{{ 'Cancel' | t }}</button>
        <button type="submit" class="btn btn-main" [disabled]="busy() || !type()" data-testid="item-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
      </div>
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class ItemFormDialogComponent {
  protected readonly data = inject<ItemFormData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<ItemFormDialogComponent, ItemFormResult>);
  protected readonly inventory = inject(InventoryService);

  protected readonly currencies = CURRENCIES;
  protected readonly importanceLabels = IMPORTANCE_LABELS;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly typeId = signal(this.data.ci?.typeId ?? this.data.from?.typeId ?? '');
  protected readonly several = signal(false);
  protected readonly types = computed(() => this.inventory.types().filter((type) => type.active || type.id === this.data.ci?.typeId));
  protected readonly type = computed(() => this.inventory.typeOf(this.typeId()));
  protected readonly exampleTag = computed(() => `${this.inventory.settings()?.tagPrefix ?? 'ZB'}-${this.type()?.tagPrefix ?? 'LAP'}-0007`);

  protected serials = '';
  protected tag = this.data.tag ?? '';
  protected storeId = '';
  protected ownerId = this.data.ci?.owner?.employeeId ?? '';
  /** Who has it now is shown even before, or without, the list. */
  protected readonly people = signal<Person[]>(this.data.ci?.owner ? [{ id: this.data.ci.owner.employeeId, name: this.data.ci.owner.name, jobTitle: '' }] : []);
  private asked = false;
  protected custom: Record<string, unknown> = Object.fromEntries(Object.entries(this.data.ci?.custom ?? {}).map(([key, value]) => [key, typeof value === 'boolean' ? String(value) : value]));
  protected readonly v = this.start();
  /** Kept while the form is open, so pressing Save again after a lost answer adds nothing twice. */
  private readonly requestId = requestId();

  constructor() {
    // Only the forms that ask for a person need the employees.
    effect(() => {
      const type = this.type();
      if (type && type.class !== 'equipment') untracked(() => this.loadPeople());
    });
    this.inventory.loadLists().then(
      () => (this.storeId ||= this.type()?.class === 'network' ? '' : (this.inventory.locations()[0]?.id ?? '')),
      (error) => this.error.set(this.inventory.explain(error)),
    );
  }

  private loadPeople(): void {
    if (this.asked) return;
    this.asked = true;
    this.inventory.people().then(
      (list) => this.people.update((before) => [...before.filter((person) => !list.some((item) => item.id === person.id)), ...list]),
      () => (this.asked = false),
    );
  }

  private start() {
    const { ci, from } = this.data;
    return {
      name: ci?.name ?? from?.name ?? '',
      serial: ci?.serial ?? '',
      cost: ci?.cost ?? from?.costPrice ?? null,
      currency: ci?.currency ?? (from?.costPrice ? from.currency : (this.inventory.settings()?.currency ?? 'XAF')),
      supplier: ci?.supplier ?? '',
      notes: ci?.notes ?? '',
      purchasedAt: ci?.purchasedAt ?? '',
      warrantyEnd: ci?.warrantyEnd ?? '',
      insuranceEnd: ci?.insuranceEnd ?? '',
      nextServiceAt: ci?.nextServiceAt ?? '',
      serviceEveryMonths: ci?.serviceEveryMonths ?? null,
      lifeYears: ci?.lifeYears ?? null,
      residualPct: ci?.residualPct ?? null,
      vendor: ci?.vendor ?? '',
      version: ci?.version ?? '',
      seats: ci?.seats ?? null,
      keyLast4: ci?.keyLast4 ?? '',
      startDate: ci?.startDate ?? '',
      endDate: ci?.endDate ?? '',
      importance: ci?.importance || 'normal',
      hours: ci?.hours ?? '',
      provider: ci?.provider ?? '',
      reference: ci?.reference ?? '',
    };
  }

  protected async submit(): Promise<void> {
    if (this.busy() || !this.type()) return;
    this.busy.set(true);
    this.error.set('');
    const values = { ...this.v, custom: this.custom, ...(this.type()!.class === 'equipment' ? {} : { ownerId: this.ownerId }) };
    try {
      if (this.data.ci) {
        await this.inventory.call('updateCi', { ciId: this.data.ci.id, ci: values });
        this.ref.close([{ ciId: this.data.ci.id, tag: this.data.ci.tag }]);
        return;
      }
      const serials = this.several()
        ? this.serials
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
        : [];
      const result = await this.inventory.call<{ items: ItemFormResult }>('createCi', {
        requestId: this.requestId,
        ci: { ...values, typeId: this.typeId(), storeId: this.storeId, tag: serials.length ? '' : this.tag, itemId: this.data.from?.id ?? '' },
        ...(serials.length ? { serials } : {}),
      });
      this.ref.close(result.items);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
