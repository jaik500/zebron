import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';

import {
  PRICED_APPLICATIONS,
  PRICE_CURRENCIES,
  PriceCurrency,
  PriceItem,
  PriceKind,
  PriceSet,
  PricingContent,
  emptyPriceSets,
  emptyPricing,
  parsePricing,
  priceItemTitle,
  publicPricing,
  publishProblems,
} from '../../../../core/pricing/pricing-core';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { firebaseFunctions } from '../../../../core/services/firebase-config';
import { PricingViewComponent } from '../../../pricing/pricing-view.component';
import { LocalTextFieldComponent } from './local-text-field.component';

interface PricingState {
  draft: PricingContent;
  version: number;
  updatedAt: number | null;
  published: PricingContent | null;
  publishedAt: number | null;
}

type TextField = 'name' | 'description' | 'unit';
type AmountField = Exclude<keyof PriceSet, 'onRequest'>;
type LinesField = 'included' | 'limits' | 'free';
interface Edited {
  language: 'en' | 'fr';
  text: string;
}

/** Same prices, whatever spaces or empty lines were typed. */
const fingerprint = (content: PricingContent): string => JSON.stringify(parsePricing(content).content);

/**
 * Admin → Prices (/admin/pricing, platform administrators): the packages and
 * application prices of /pricing. Work happens on a draft; Publish copies the
 * draft, without its hidden prices, to the site. Everything goes through the
 * pricingAction function, which checks each value and records publishing in
 * the audit log.
 */
@Component({
  selector: 'app-pricing-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, LocalTextFieldComponent, PricingViewComponent],
  host: { '(window:beforeunload)': 'warnUnsaved($event)' },
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex min-h-8 max-w-7xl items-center justify-between gap-3 px-4 py-1 sm:px-6 lg:px-8">
          <div class="min-w-0">
            <h1 class="sr-only">Prices</h1>
            <p class="truncate text-[13px] font-medium text-white">Prices of the applications and packages, as visitors see them on the Prices page.</p>
          </div>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin"><mat-icon>arrow_back</mat-icon>Admin</a>
        </div>
      </header>

      <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        @if (loading()) {
          <p class="text-sm text-gray-600" role="status">Loading the prices…</p>
        } @else if (failed()) {
          <section class="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
            <p class="whitespace-pre-line">{{ error() }}</p>
            <button mat-stroked-button type="button" class="mt-3" (click)="load()">Try again</button>
          </section>
        } @else {
          <!-- Status and actions: stay in view while editing -->
          <section class="sticky top-14 z-20 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="publishedAt() ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'" data-testid="pricing-status">
                {{ publishedAt() ? 'Published' : 'Not published' }}
              </span>
              <p class="min-w-0 flex-1 text-sm text-gray-600">
                @if (publishedAt(); as at) {
                  Since {{ at | date: 'medium' }}.
                  @if (different()) { <strong class="text-amber-800">This draft is different from the site.</strong> }
                } @else {
                  Visitors see "Prices are being prepared" and no link to the page.
                }
                @if (dirty()) { <strong class="text-amber-800">Changes not saved.</strong> }
              </p>
              <div class="flex flex-wrap gap-2">
                <button mat-stroked-button type="button" (click)="preview.set(!preview())" [attr.aria-pressed]="preview()">{{ preview() ? 'Back to editing' : 'Preview' }}</button>
                <button mat-stroked-button type="button" [disabled]="busy() || !dirty()" (click)="save()">Save draft</button>
                <button mat-flat-button type="button" [disabled]="busy() || (!dirty() && !different())" (click)="publish()">Publish</button>
                @if (publishedAt()) {
                  <button mat-button type="button" class="!text-red-700" [disabled]="busy()" (click)="unpublish()">Take off the site</button>
                }
              </div>
            </div>
            @if (message()) {
              <p class="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status">{{ message() }}</p>
            }
            @if (error()) {
              <p class="mt-3 max-h-40 overflow-y-auto whitespace-pre-line rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ error() }}</p>
            }
          </section>

          @if (preview()) {
            <section class="mt-5" aria-label="Preview">
              <div class="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                Preview of this draft, without the hidden prices.
                @for (language of languages; track language.key) {
                  <button type="button" class="rounded-full border px-3 py-1 font-semibold" [class]="previewLanguage() === language.key ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700'" [attr.aria-pressed]="previewLanguage() === language.key" (click)="previewLanguage.set(language.key)">{{ language.name }}</button>
                }
              </div>
              <div class="mt-3 rounded-2xl border border-gray-200 bg-slate-50 p-4 sm:p-6">
                @if (visible().items.length) {
                  <app-pricing-view [content]="visible()" [language]="previewLanguage()" [(currency)]="previewCurrency" />
                } @else {
                  <p class="text-sm text-gray-600">Nothing to show yet: add a price that is not hidden.</p>
                }
              </div>
            </section>
          } @else {
            @if (todo().length) {
              <details class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <summary class="cursor-pointer font-semibold">To do before publishing: {{ todo().length }}</summary>
                <ul class="mt-2 list-disc space-y-1 pl-5">
                  @for (problem of todo(); track $index) { <li>{{ problem }}</li> }
                </ul>
              </details>
            }

            @for (group of groups; track group.kind) {
              <section class="mt-7" [attr.aria-label]="group.title">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 class="text-lg font-bold text-navy">{{ group.title }}</h2>
                    <p class="text-sm text-gray-600">{{ group.text }}</p>
                  </div>
                  <button mat-stroked-button type="button" (click)="add(group.kind)"><mat-icon>add</mat-icon>{{ group.add }}</button>
                </div>

                <ol class="mt-3 space-y-3">
                  @for (item of itemsOf(group.kind); track item.id; let first = $first, last = $last) {
                    <li class="rounded-xl border border-gray-200 bg-white" [attr.data-testid]="'price-' + item.kind">
                      <div class="flex flex-wrap items-center gap-1 p-3">
                        <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" [attr.aria-expanded]="open() === item.id" (click)="open.set(open() === item.id ? '' : item.id)">
                          <mat-icon class="shrink-0 text-gray-500" aria-hidden="true">{{ open() === item.id ? 'expand_less' : 'expand_more' }}</mat-icon>
                          <span class="min-w-0 break-words font-semibold text-navy" [class.opacity-60]="item.hidden">{{ title(item) }}</span>
                          @if (item.notYet) { <span class="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Not yet</span> }
                          @if (item.hidden) { <span class="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">Hidden</span> }
                        </button>
                        <button mat-icon-button type="button" [disabled]="first" (click)="move(item, -1)" [attr.aria-label]="'Move up: ' + title(item)" title="Move up"><mat-icon>arrow_upward</mat-icon></button>
                        <button mat-icon-button type="button" [disabled]="last" (click)="move(item, 1)" [attr.aria-label]="'Move down: ' + title(item)" title="Move down"><mat-icon>arrow_downward</mat-icon></button>
                        <button mat-icon-button type="button" (click)="toggleHidden(item)" [attr.aria-label]="(item.hidden ? 'Show: ' : 'Hide: ') + title(item)" [title]="item.hidden ? 'Show to visitors' : 'Hide from visitors'"><mat-icon>{{ item.hidden ? 'visibility_off' : 'visibility' }}</mat-icon></button>
                        <button mat-icon-button type="button" (click)="remove(item)" [attr.aria-label]="'Delete: ' + title(item)" title="Delete"><mat-icon>delete</mat-icon></button>
                      </div>
                      @if (item.hidden) {
                        <p class="mx-3 mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="price-hidden-note"><strong>Not visible to the public, not offered yet.</strong> Saved here with its prices, so nobody has to create it again. To offer it, press the eye, then Publish.</p>
                      }

                      @if (open() === item.id) {
                        <div class="space-y-5 border-t border-gray-100 p-4">
                          @if (item.kind === 'application') {
                            <label class="block text-sm font-semibold text-gray-800">
                              Application
                              <select class="mt-1 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-normal sm:max-w-sm" (change)="chooseApplication(item, $event)">
                                <option value="" [selected]="!item.applications.length">Choose…</option>
                                @for (application of applications; track application.id) {
                                  <option [value]="application.id" [selected]="item.applications[0] === application.id">{{ application.en }}</option>
                                }
                              </select>
                            </label>
                            <app-local-text-field label="Plan name (optional)" hint="Only when the application has several plans." [value]="item.name" (changed)="setText(item, 'name', $event)" />
                          } @else if (item.kind === 'addon') {
                            <app-local-text-field label="Add-on name" [value]="item.name" (changed)="setText(item, 'name', $event)" />
                          } @else {
                            <app-local-text-field label="Package name" [value]="item.name" (changed)="setText(item, 'name', $event)" />
                            <fieldset>
                              <legend class="text-sm font-semibold text-gray-800">Applications in the package</legend>
                              <div class="mt-1 flex flex-wrap gap-2">
                                @for (application of applications; track application.id) {
                                  <label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm">
                                    <input type="checkbox" [checked]="item.applications.includes(application.id)" (change)="toggleApplication(item, application.id)" />
                                    {{ application.en }}
                                  </label>
                                }
                              </div>
                            </fieldset>
                          }
                          <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-gray-800">
                            <input type="checkbox" [checked]="item.notYet" (change)="toggleNotYet(item)" />
                            Not available yet (visitors see this mark)
                          </label>
                          <app-local-text-field label="One-line description" [value]="item.description" (changed)="setText(item, 'description', $event)" />

                          <fieldset>
                            <legend class="text-sm font-semibold text-gray-800">Prices</legend>
                            <p class="text-xs text-gray-500">Type each currency yourself: nothing is converted. 0 means free. A country with no price and no On request does not see this at all.</p>
                            <div class="mt-1 grid gap-3 sm:grid-cols-2">
                              @for (currency of currencies; track currency) {
                                <div class="rounded-lg border border-gray-200 p-3">
                                  <p class="text-sm font-semibold text-gray-800">{{ currency === 'XAF' ? 'Cameroon, in FCFA' : 'United States, in US dollars' }}</p>
                                  <label class="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                                    <input type="checkbox" [checked]="item.prices[currency].onRequest" (change)="toggleOnRequest(item, currency)" [attr.aria-label]="'On request, ' + currency" />
                                    On request (no amount shown)
                                  </label>
                                  @for (field of fieldsOf(item.kind); track field.key) {
                                    <label class="mt-2 flex items-center justify-between gap-3 text-sm text-gray-700">
                                      {{ field.label }}
                                      <input type="number" min="0" [step]="currency === 'XAF' ? 1 : 0.01" inputmode="decimal" class="h-10 w-32 shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-right text-sm"
                                        [disabled]="item.prices[currency].onRequest" [attr.aria-label]="field.label + ', ' + currency" [value]="item.prices[currency][field.key] ?? ''" (input)="setPrice(item, currency, field.key, $event)" />
                                    </label>
                                  }
                                </div>
                              }
                            </div>
                          </fieldset>
                          <app-local-text-field label="What the price is for (optional)" hint="Shown under the price, for example: per till. For a single price, always say it: once, per message, per session." [value]="item.unit" (changed)="setText(item, 'unit', $event)" />

                          @for (field of lineFields; track field.key) {
                            <app-local-text-field [label]="field.label" hint="One per line, the same lines in both languages." [rows]="4" [value]="item[field.key]" (changed)="setLines(item, field.key, $event)" />
                          }
                        </div>
                      }
                    </li>
                  } @empty {
                    <li class="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-600">None yet.</li>
                  }
                </ol>
              </section>
            }

            <section class="mt-7 space-y-5 rounded-xl border border-gray-200 bg-white p-4" aria-label="For the whole page">
              <h2 class="text-lg font-bold text-navy">For the whole page</h2>
              <app-local-text-field label="The Zebron basics (optional)" hint="What every package contains, one per line, the same lines in both languages. Shown once, under the packages." [rows]="8" [value]="content().basics" (changed)="setBasics($event)" />
              <app-local-text-field label="Free on Zebron" hint="What costs nothing, one per line, the same lines in both languages." [rows]="4" [value]="content().free" (changed)="setFree($event)" />
              @for (currency of currencies; track currency) {
                <app-local-text-field [label]="(currency === 'XAF' ? 'Tax note for Cameroon, FCFA' : 'Tax note for the United States, US dollars') + ' (optional)'" hint="Shown beside every amount of that country, for example: VAT included. Leave empty when nothing is decided." [value]="content().tax[currency]" (changed)="setTax(currency, $event)" />
              }
              <app-local-text-field label="Note under the prices (optional)" hint="Shown in both countries." [rows]="3" [value]="content().note" (changed)="setNote($event)" />
            </section>
          }
        }
      </main>
    </div>
  `,
})
export class PricingAdminComponent {
  private readonly confirmation = inject(ConfirmationService);

  protected readonly applications = PRICED_APPLICATIONS;
  protected readonly currencies = PRICE_CURRENCIES;
  protected readonly languages = [
    { key: 'en', name: 'English' },
    { key: 'fr', name: 'French' },
  ] as const;
  protected readonly groups: { kind: PriceKind; title: string; text: string; add: string }[] = [
    { kind: 'package', title: 'Packages', text: 'One price for one or more applications. Shown first.', add: 'Add a package' },
    { kind: 'application', title: 'Applications', text: 'The price of one application on its own.', add: 'Add an application' },
    { kind: 'addon', title: 'On-demand add-ons', text: 'Optional extras, in no application or package. Shown last.', add: 'Add an add-on' },
  ];
  protected readonly priceFields: { key: AmountField; label: string }[] = [
    { key: 'monthly', label: 'Per month' },
    { key: 'yearly', label: 'Per year' },
    { key: 'setup', label: 'One-time setup fee' },
  ];
  protected fieldsOf(kind: PriceKind): { key: AmountField; label: string }[] {
    return kind === 'addon' ? [...this.priceFields, { key: 'single', label: 'Single price' }] : this.priceFields;
  }
  protected readonly lineFields: { key: LinesField; label: string }[] = [
    { key: 'included', label: 'What is included' },
    { key: 'limits', label: 'Limits' },
    { key: 'free', label: 'What is free in it' },
  ];

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly preview = signal(false);
  protected readonly previewLanguage = signal<'en' | 'fr'>('en');
  protected readonly previewCurrency = signal<PriceCurrency>('XAF');
  /** The price being edited. */
  protected readonly open = signal('');

  protected readonly content = signal<PricingContent>(emptyPricing());
  private readonly saved = signal<PricingContent>(emptyPricing());
  private readonly version = signal(0);
  private readonly live = signal<PricingContent | null>(null);
  protected readonly publishedAt = signal<number | null>(null);

  /** As it will be saved: spaces and empty lines removed. */
  private readonly clean = computed(() => parsePricing(this.content()));
  protected readonly visible = computed(() => publicPricing(this.clean().content));
  protected readonly dirty = computed(() => fingerprint(this.content()) !== fingerprint(this.saved()));
  /** The draft would change what visitors see. */
  protected readonly different = computed(() => {
    const live = this.live();
    return !live || fingerprint(this.visible()) !== fingerprint(live);
  });
  protected readonly todo = computed(() => {
    const { content, errors } = this.clean();
    return [...errors, ...publishProblems(content)];
  });

  constructor() {
    void this.load();
  }

  protected itemsOf(kind: PriceKind): PriceItem[] {
    return this.content().items.filter((item) => item.kind === kind);
  }

  protected title(item: PriceItem): string {
    return priceItemTitle(item, 'en').trim() || { package: 'New package', application: 'New application price', addon: 'New add-on' }[item.kind];
  }

  // ---- Editing -----------------------------------------------------------

  private change(edit: (content: PricingContent) => void): void {
    this.message.set('');
    this.content.update((content) => {
      const next = structuredClone(content);
      edit(next);
      return next;
    });
  }

  private changeItem(item: PriceItem, edit: (item: PriceItem) => void): void {
    this.change((content) => {
      const target = content.items.find((candidate) => candidate.id === item.id);
      if (target) edit(target);
    });
  }

  protected add(kind: PriceKind): void {
    const lines = () => ({ en: [] as string[], fr: [] as string[] });
    const text = () => ({ en: '', fr: '' });
    const id = crypto.randomUUID();
    this.change((content) =>
      content.items.push({
        id, kind, applications: [], name: text(), description: text(), unit: text(),
        included: lines(), limits: lines(), free: lines(), prices: emptyPriceSets(), hidden: false, notYet: false,
      }),
    );
    this.open.set(id);
  }

  /** Up or down among the prices of the same kind. */
  protected move(item: PriceItem, step: -1 | 1): void {
    this.change((content) => {
      const same = content.items.filter((candidate) => candidate.kind === item.kind);
      const neighbour = same[same.findIndex((candidate) => candidate.id === item.id) + step];
      if (!neighbour) return;
      const from = content.items.findIndex((candidate) => candidate.id === item.id);
      const to = content.items.findIndex((candidate) => candidate.id === neighbour.id);
      [content.items[from], content.items[to]] = [content.items[to], content.items[from]];
    });
  }

  protected toggleHidden(item: PriceItem): void {
    this.changeItem(item, (target) => (target.hidden = !target.hidden));
  }

  protected toggleNotYet(item: PriceItem): void {
    this.changeItem(item, (target) => (target.notYet = !target.notYet));
  }

  protected async remove(item: PriceItem): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Delete this price?',
      message: `${this.title(item)} is removed from the draft. The site changes only when you publish. To keep it for later, hide it instead.`,
      confirmText: 'Delete',
    });
    if (confirmed) this.change((content) => (content.items = content.items.filter((candidate) => candidate.id !== item.id)));
  }

  protected chooseApplication(item: PriceItem, event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.changeItem(item, (target) => (target.applications = id ? [id] : []));
  }

  protected toggleApplication(item: PriceItem, id: string): void {
    this.changeItem(item, (target) => {
      target.applications = target.applications.includes(id) ? target.applications.filter((candidate) => candidate !== id) : [...target.applications, id];
    });
  }

  protected setText(item: PriceItem, field: TextField, edited: Edited): void {
    this.changeItem(item, (target) => (target[field][edited.language] = edited.text));
  }

  protected setLines(item: PriceItem, field: LinesField, edited: Edited): void {
    this.changeItem(item, (target) => (target[field][edited.language] = edited.text.split('\n')));
  }

  protected setPrice(item: PriceItem, currency: PriceCurrency, field: AmountField, event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.changeItem(item, (target) => (target.prices[currency][field] = Number.isNaN(value) ? null : value));
  }

  /** On request replaces the amounts of that country. */
  protected toggleOnRequest(item: PriceItem, currency: PriceCurrency): void {
    this.changeItem(item, (target) => {
      const onRequest = !target.prices[currency].onRequest;
      target.prices[currency] = onRequest ? { ...emptyPriceSets()[currency], onRequest } : { ...target.prices[currency], onRequest };
    });
  }

  protected setTax(currency: PriceCurrency, edited: Edited): void {
    this.change((content) => (content.tax[currency][edited.language] = edited.text));
  }

  protected setBasics(edited: Edited): void {
    this.change((content) => (content.basics[edited.language] = edited.text.split('\n')));
  }

  protected setFree(edited: Edited): void {
    this.change((content) => (content.free[edited.language] = edited.text.split('\n')));
  }

  protected setNote(edited: Edited): void {
    this.change((content) => (content.note[edited.language] = edited.text));
  }

  // ---- Saving and publishing ---------------------------------------------

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    if (!(await this.call({ action: 'load' }))) this.failed.set(true);
    this.loading.set(false);
  }

  protected async save(): Promise<boolean> {
    const saved = await this.call({ action: 'save', content: this.clean().content, version: this.version() });
    if (saved) this.message.set('Draft saved. The site has not changed.');
    return saved;
  }

  protected async publish(): Promise<void> {
    const problems = this.todo();
    if (problems.length) {
      this.message.set('');
      this.error.set(['Not published. First:', ...problems].join('\n'));
      return;
    }
    const count = this.visible().items.length;
    const confirmed = await this.confirmation.confirm({
      title: 'Publish these prices?',
      message: `Everyone will see ${count === 1 ? '1 price' : `${count} prices`} on zebron.org/pricing within about 2 minutes, with links from the footer, All apps, Zebron Cameroon and Contract & Billing.`,
      confirmText: 'Publish',
    });
    if (!confirmed) return;
    if (this.dirty() && !(await this.save())) return;
    if (await this.call({ action: 'publish', version: this.version() })) this.message.set('Published. Visitors see these prices within about 2 minutes.');
  }

  protected async unpublish(): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Take the prices off the site?',
      message: 'Visitors will see "Prices are being prepared" and the links disappear within about 2 minutes. Your draft stays here.',
      confirmText: 'Take off the site',
    });
    if (confirmed && (await this.call({ action: 'unpublish' }, true))) this.message.set('The prices are off the site. The draft is still here.');
  }

  /** Runs the function and shows its answer; `keepDraft` leaves what is being typed. */
  private async call(data: Record<string, unknown>, keepDraft = false): Promise<boolean> {
    this.busy.set(true);
    this.message.set('');
    this.error.set('');
    try {
      const { data: state } = await httpsCallable<Record<string, unknown>, PricingState>(firebaseFunctions, 'pricingAction')(data);
      this.live.set(state.published);
      this.publishedAt.set(state.publishedAt);
      if (!keepDraft) {
        this.saved.set(state.draft);
        this.version.set(state.version);
        this.content.set(state.draft);
      }
      return true;
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Something went wrong. Try again.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  // ---- Leaving with unsaved changes --------------------------------------

  protected warnUnsaved(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  /** Used by the route's canDeactivate. */
  canLeave(): boolean | Promise<boolean> {
    return (
      !this.dirty() ||
      this.confirmation.confirm({
        title: 'Leave without saving?',
        message: 'Your changes to the prices are not saved.',
        confirmText: 'Leave',
      })
    );
  }
}
