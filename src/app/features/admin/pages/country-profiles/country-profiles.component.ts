import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { ConfigurationService } from '../../../../core/configuration/configuration.service';
import {
  COUNTRY_DEFAULTS,
  EmergencyNumber,
  SETTING_DEFINITIONS,
  SettingDefinition,
  SettingKey,
  behaviorOf,
  resolveSettings,
  validSettingValue,
} from '../../../../core/configuration/settings-register';
import { ZEBRON_COUNTRIES } from '../../../../core/country/country';
import { firebaseFunctions, firestore } from '../../../../core/services/firebase-config';

type Draft = Record<string, string | EmergencyNumber[]>;

/**
 * Admin → Configuration → Country profiles (ZEB-PLT-ARC-003, phase 1).
 * Platform administrators change a country's settings (emergency numbers,
 * local helpline, how the assistant describes Zebron there). Saves go
 * through updateCountryProfile, which checks each value and records the
 * change in the audit log. "Use the default" removes the change.
 */
@Component({
  selector: 'app-country-profiles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <a routerLink="/admin/configuration/overview" class="text-sm font-semibold text-brand hover:underline">← Control Center</a>
      <h1 class="mt-2 text-2xl font-bold text-navy">Country profiles</h1>
      <p class="mt-1 text-sm text-gray-600">
        Settings that change by country. Each country starts from Zebron's defaults; what you change here applies to
        everyone in that country within about 5 minutes, and is recorded in the audit log.
      </p>

      <div class="mt-5 flex gap-2" role="tablist" aria-label="Country">
        @for (country of countries; track country.code) {
          <button type="button" role="tab" class="rounded-full border px-4 py-1.5 text-sm font-semibold"
            [attr.aria-selected]="code() === country.code"
            [class]="code() === country.code ? 'border-brand bg-brand text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-brand'"
            (click)="choose(country.code)">
            {{ country.name }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="mt-6 h-40 animate-pulse rounded-2xl bg-gray-100" aria-hidden="true"></div>
      } @else {
        <p class="mt-3 text-xs text-gray-500">
          @if (version()) { Version {{ version() }} of the saved changes. } @else { No changes saved: Zebron's defaults apply. }
        </p>

        <div class="mt-4 space-y-4">
          @for (definition of definitions; track definition.key) {
            @let changed = saved()[definition.key] !== undefined;
            <section class="rounded-2xl border border-gray-200 bg-white p-5" [attr.aria-labelledby]="'setting-' + definition.key">
              <div class="flex flex-wrap items-baseline justify-between gap-2">
                <h2 [id]="'setting-' + definition.key" class="text-base font-semibold text-navy">{{ definition.label }}</h2>
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="changed ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'">
                  {{ changed ? 'Changed for this country' : 'Default' }} · {{ behavior(definition) }}
                </span>
              </div>
              <p class="mt-1 text-sm text-gray-600">{{ definition.description }}</p>

              @switch (definition.kind) {
                @case ('emergencyNumbers') {
                  <div class="mt-3 space-y-2">
                    @for (item of numbers(definition.key); track $index; let i = $index) {
                      <div class="grid grid-cols-[1fr_1fr_7rem_auto] items-center gap-2">
                        <input class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" [ngModel]="item.label" (ngModelChange)="editNumber(definition.key, i, 'label', $event)" [attr.aria-label]="'Label in English, row ' + (i + 1)" placeholder="Label (English)" />
                        <input class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" [ngModel]="item.labelFr" (ngModelChange)="editNumber(definition.key, i, 'labelFr', $event)" [attr.aria-label]="'Label in French, row ' + (i + 1)" placeholder="Libellé (français)" />
                        <input class="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" inputmode="tel" [ngModel]="item.number" (ngModelChange)="editNumber(definition.key, i, 'number', $event)" [attr.aria-label]="'Number, row ' + (i + 1)" placeholder="117" />
                        <button mat-icon-button type="button" (click)="removeNumber(definition.key, i)" [attr.aria-label]="'Remove row ' + (i + 1)"><mat-icon>delete</mat-icon></button>
                      </div>
                    }
                    @if (numbers(definition.key).length < definition.maxLength) {
                      <button type="button" class="text-sm font-semibold text-brand hover:underline" (click)="addNumber(definition.key)">+ Add a number</button>
                    }
                  </div>
                }
                @case ('phone') {
                  <input class="mt-3 w-40 rounded-lg border border-gray-300 px-2 py-1.5 text-sm" inputmode="tel" [ngModel]="text(definition.key)" (ngModelChange)="setText(definition.key, $event)" [attr.aria-label]="definition.label" placeholder="None" />
                }
                @default {
                  <textarea class="mt-3 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" rows="2" [attr.maxlength]="definition.maxLength" [ngModel]="text(definition.key)" (ngModelChange)="setText(definition.key, $event)" [attr.aria-label]="definition.label"></textarea>
                }
              }

              @if (!valid(definition.key)) {
                <p class="mt-2 text-sm text-red-700" role="alert">This value isn't valid: numbers use digits only (2 to 15), and every row needs both labels.</p>
              }

              <div class="mt-3 flex flex-wrap gap-2">
                <button mat-flat-button color="primary" type="button" [disabled]="busy() || !dirty(definition.key) || !valid(definition.key)" (click)="save(definition.key, draft()[definition.key])">Save</button>
                @if (changed) {
                  <button mat-stroked-button type="button" [disabled]="busy()" (click)="save(definition.key, null)">Use the default</button>
                }
              </div>
            </section>
          }
        </div>
      }

      @if (message()) {
        <p class="mt-4 rounded-lg bg-brand-faint px-3 py-2 text-sm text-navy" role="status">{{ message() }}</p>
      }
    </div>
  `,
})
export class CountryProfilesComponent {
  private readonly configuration = inject(ConfigurationService);

  protected readonly countries = ZEBRON_COUNTRIES.filter((country) => country.code in COUNTRY_DEFAULTS);
  protected readonly definitions = SETTING_DEFINITIONS.filter((definition) => definition.changeableAt.includes('country'));

  protected readonly code = signal(this.countries[0].code as string);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly version = signal(0);
  /** Changes saved for the country (countryProfiles/{code}.settings). */
  protected readonly saved = signal<Record<string, unknown>>({});
  /** What the form shows, starting from the effective values. */
  protected readonly draft = signal<Draft>({});
  private readonly effective = computed(() => resolveSettings({ country: this.code(), countryChanges: this.saved() }));

  constructor() {
    void this.load();
  }

  protected behavior(definition: SettingDefinition): string {
    return { mandatory: 'Same everywhere', inherited: 'Set per country', overridable: 'Organizations may change it' }[behaviorOf(definition)];
  }

  protected choose(code: string): void {
    if (code === this.code()) return;
    this.code.set(code);
    this.message.set('');
    void this.load();
  }

  protected numbers(key: SettingKey): EmergencyNumber[] {
    return (this.draft()[key] as EmergencyNumber[] | undefined) ?? [];
  }

  protected text(key: SettingKey): string {
    return (this.draft()[key] as string | undefined) ?? '';
  }

  protected setText(key: SettingKey, value: string): void {
    this.draft.update((draft) => ({ ...draft, [key]: value }));
  }

  protected editNumber(key: SettingKey, index: number, field: keyof EmergencyNumber, value: string): void {
    const list = this.numbers(key).map((item, i) => (i === index ? { ...item, [field]: field === 'number' ? value.replace(/[^\d+]/g, '') : value } : item));
    this.draft.update((draft) => ({ ...draft, [key]: list }));
  }

  protected addNumber(key: SettingKey): void {
    this.draft.update((draft) => ({ ...draft, [key]: [...this.numbers(key), { label: '', labelFr: '', number: '' }] }));
  }

  protected removeNumber(key: SettingKey, index: number): void {
    this.draft.update((draft) => ({ ...draft, [key]: this.numbers(key).filter((_, i) => i !== index) }));
  }

  protected valid(key: SettingKey): boolean {
    return validSettingValue(key, this.draft()[key]);
  }

  protected dirty(key: SettingKey): boolean {
    return JSON.stringify(this.draft()[key]) !== JSON.stringify(this.effective()[key]);
  }

  protected async save(key: SettingKey, value: unknown): Promise<void> {
    this.busy.set(true);
    this.message.set('');
    try {
      const update = httpsCallable<{ country: string; changes: Record<string, unknown> }, { version: number }>(firebaseFunctions, 'updateCountryProfile');
      const result = await update({ country: this.code(), changes: { [key]: value } });
      this.message.set(`Saved (version ${result.data.version}). It applies everywhere within about 5 minutes.`);
      this.configuration.forget(this.code());
      await this.load();
    } catch (error) {
      this.message.set(error instanceof Error ? error.message : 'Could not save. Try again.');
    } finally {
      this.busy.set(false);
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const snapshot = await getDoc(doc(firestore, 'countryProfiles', this.code()));
      this.saved.set((snapshot.data()?.['settings'] as Record<string, unknown> | undefined) ?? {});
      this.version.set((snapshot.data()?.['version'] as number | undefined) ?? 0);
    } catch {
      this.saved.set({});
      this.version.set(0);
    }
    const effective = this.effective();
    this.draft.set(Object.fromEntries(this.definitions.map((definition) => [definition.key, structuredClone(effective[definition.key])])) as Draft);
    this.loading.set(false);
  }
}
