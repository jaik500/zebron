import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { formatMoney } from '../../core/country/money';
import {
  PRICED_APPLICATIONS,
  PRICE_CURRENCIES,
  PriceCurrency,
  PriceItem,
  PricingContent,
  isOffered,
  priceItemTitle,
  pricedApplicationName,
} from '../../core/pricing/pricing-core';
import { pricingText } from './pricing.i18n';

interface PriceCard {
  id: string;
  title: string;
  icon: string;
  description: string;
  notYet: boolean;
  unit: string;
  applications: string[];
  /** The larger price and, when there are two, the smaller one. */
  main: { amount: string; period: string } | null;
  other: { amount: string; period: string } | null;
  setup: string;
  /** Such as "VAT included", when an amount is shown. */
  tax: string;
  parts: { title: string; icon: string; tone: string; lines: string[] }[];
}

/**
 * The prices as visitors see them, in one language and one currency. Used by
 * /pricing and by the preview in Admin → Prices. It only shows what was
 * entered: no conversion between currencies and no computed discount.
 */
@Component({
  selector: 'app-pricing-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, MatIconModule],
  template: `
    @if (currencyChoice()) {
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2" role="group" [attr.aria-label]="t().countryLabel">
      <span class="text-sm font-semibold text-slate-600">{{ t().countryLabel }}</span>
      <div class="inline-flex max-w-full rounded-full border border-slate-200 bg-white p-1">
        @for (code of currencies; track code) {
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            [class]="currency() === code ? 'bg-brand text-white' : 'text-slate-600 hover:text-brand'"
            [attr.aria-pressed]="currency() === code"
            (click)="currency.set(code)"
          >{{ code === 'XAF' ? t().countryXAF : t().countryUSD }}</button>
        }
      </div>
    </div>
    }

    @if (!packages().length && !applications().length && !addons().length) {
      <p class="mt-8 text-slate-600" data-testid="pricing-none-here">{{ t().noneHere }}</p>
    }

    @if (packages().length) {
      <section class="mt-8" aria-labelledby="pricing-packages">
        <h2 id="pricing-packages" class="text-2xl font-black text-navy">{{ t().packagesTitle }}</h2>
        <p class="mt-1 text-slate-600">{{ t().packagesText }}</p>
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (card of packages(); track card.id) {
            <ng-container [ngTemplateOutlet]="priceCard" [ngTemplateOutletContext]="{ $implicit: card }" />
          }
        </div>
        <!-- Once for all packages, instead of the same lines in each card -->
        @if (basics().length) {
          <div class="mt-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" data-testid="pricing-basics">
            <h3 class="text-xl font-black text-navy">{{ t().basicsTitle }}</h3>
            <ul class="mt-3 grid gap-x-6 gap-y-2 text-slate-700 sm:grid-cols-2">
              @for (line of basics(); track $index) {
                <li class="flex gap-2">
                  <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-emerald-700" aria-hidden="true">check</mat-icon>
                  <span class="min-w-0 break-words">{{ line }}</span>
                </li>
              }
            </ul>
          </div>
        }
      </section>
    }

    @if (applications().length) {
      <section class="mt-10" aria-labelledby="pricing-applications">
        <h2 id="pricing-applications" class="text-2xl font-black text-navy">{{ t().applicationsTitle }}</h2>
        <p class="mt-1 text-slate-600">{{ t().applicationsText }}</p>
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (card of applications(); track card.id) {
            <ng-container [ngTemplateOutlet]="priceCard" [ngTemplateOutletContext]="{ $implicit: card }" />
          }
        </div>
      </section>
    }

    <!-- Apart from the products: optional, in no application or package -->
    @if (addons().length) {
      <section class="mt-12 border-t border-slate-300 pt-8" aria-labelledby="pricing-addons" data-testid="pricing-addons">
        <h2 id="pricing-addons" class="text-2xl font-black text-navy">{{ t().addonsTitle }}</h2>
        <p class="mt-1 text-slate-600">{{ t().addonsText }}</p>
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (card of addons(); track card.id) {
            <ng-container [ngTemplateOutlet]="priceCard" [ngTemplateOutletContext]="{ $implicit: card }" />
          }
        </div>
      </section>
    }

    @if (freeLines().length) {
      <section class="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6" aria-labelledby="pricing-free">
        <h2 id="pricing-free" class="text-xl font-black text-navy">{{ t().freeTitle }}</h2>
        <ul class="mt-3 grid gap-x-6 gap-y-2 text-slate-700 sm:grid-cols-2">
          @for (line of freeLines(); track $index) {
            <li class="flex gap-2">
              <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-emerald-700" aria-hidden="true">check_circle</mat-icon>
              <span class="min-w-0 break-words">{{ line }}</span>
            </li>
          }
        </ul>
      </section>
    }

    @if (note()) {
      <p class="mt-6 whitespace-pre-line break-words text-sm text-slate-600">{{ note() }}</p>
    }

    <section class="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="pricing-start">
      <h2 id="pricing-start" class="text-xl font-black text-navy">{{ t().startTitle }}</h2>
      <p class="mt-2 max-w-3xl text-slate-600">{{ t().startText }}</p>
      <p class="mt-2 max-w-3xl text-sm text-slate-600">{{ t().memberText }}</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <a routerLink="/organizations/apply" class="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark">
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">domain_add</mat-icon>
          {{ t().apply }}
        </a>
        <a routerLink="/contact" class="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-brand hover:text-brand">
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">mail</mat-icon>
          {{ t().contact }}
        </a>
      </div>
    </section>

    <ng-template #priceCard let-card>
      <article class="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="price-card">
        <div class="flex items-center gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <mat-icon aria-hidden="true">{{ card.icon }}</mat-icon>
          </span>
          <h3 class="min-w-0 break-words text-lg font-black leading-tight text-navy">{{ card.title }}</h3>
        </div>
        @if (card.notYet) {
          <p class="mt-3 self-start rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{{ t().notYet }}</p>
        }
        <p class="mt-3 break-words text-sm leading-relaxed text-slate-600">{{ card.description }}</p>

        <div class="mt-4 border-t border-slate-200 pt-4">
          @if (card.main) {
            <p class="text-navy">
              <span class="text-2xl font-black tabular-nums">{{ card.main.amount }}</span>
              <span class="ml-1 text-sm font-semibold text-slate-600">{{ card.main.period }}</span>
            </p>
            @if (card.other) {
              <p class="mt-1 text-sm text-slate-600">
                {{ t().or }} <span class="font-bold tabular-nums text-navy">{{ card.other.amount }}</span> {{ card.other.period }}
              </p>
            }
            @if (card.unit) {
              <p class="mt-1 text-sm text-slate-600">{{ card.unit }}</p>
            }
            @if (card.setup) {
              <p class="mt-2 text-sm text-slate-600">{{ card.setup }}</p>
            }
            @if (card.tax) {
              <p class="mt-1 text-sm text-slate-600">{{ card.tax }}</p>
            }
          } @else {
            <p class="text-2xl font-black text-navy">{{ t().onRequest }}</p>
            @if (card.unit) {
              <p class="mt-1 text-sm text-slate-600">{{ card.unit }}</p>
            }
            @if (!card.notYet) {
              <p class="mt-1 text-sm font-semibold">
                <a routerLink="/contact" class="text-brand hover:underline">{{ t().askPrice }}</a>
              </p>
            }
          }
        </div>

        @if (card.applications.length) {
          <h4 class="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">{{ t().contains }}</h4>
          <ul class="mt-2 flex flex-wrap gap-1.5">
            @for (name of card.applications; track name) {
              <li class="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{{ name }}</li>
            }
          </ul>
        }

        @for (part of card.parts; track part.title) {
          <h4 class="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">{{ part.title }}</h4>
          <ul class="mt-2 space-y-1.5 text-sm text-slate-700">
            @for (line of part.lines; track $index) {
              <li class="flex gap-2">
                <mat-icon class="!h-5 !w-5 shrink-0 !text-[18px]" [class]="part.tone" aria-hidden="true">{{ part.icon }}</mat-icon>
                <span class="min-w-0 break-words">{{ line }}</span>
              </li>
            }
          </ul>
        }
      </article>
    </ng-template>
  `,
})
export class PricingViewComponent {
  readonly content = input.required<PricingContent>();
  /** 'en' or 'fr'. */
  readonly language = input.required<string>();
  readonly currency = model.required<PriceCurrency>();
  /** The two currency buttons: Admin → Prices has them, /pricing has its own dropdown. */
  readonly currencyChoice = input(true);

  protected readonly currencies = PRICE_CURRENCIES;
  protected readonly t = computed(() => pricingText(this.language()));
  private readonly key = computed<'en' | 'fr'>(() => (this.language() === 'fr' ? 'fr' : 'en'));

  protected readonly packages = computed(() => this.cards('package'));
  protected readonly applications = computed(() => this.cards('application'));
  protected readonly addons = computed(() => this.cards('addon'));
  protected readonly basics = computed(() => this.content().basics[this.key()]);
  protected readonly freeLines = computed(() => this.content().free[this.key()]);
  protected readonly note = computed(() => this.content().note[this.key()]);

  private cards(kind: PriceItem['kind']): PriceCard[] {
    return this.content()
      .items.filter((item) => item.kind === kind && isOffered(item, this.currency()))
      .map((item) => this.card(item));
  }

  private card(item: PriceItem): PriceCard {
    const t = this.t();
    const key = this.key();
    const prices = item.prices[this.currency()];
    // "Free", not "Free / month"; and only once when both are free.
    const price = (amount: number | null, period: string) => (amount === null ? null : { amount: this.money(amount), period: amount === 0 ? '' : period });
    const monthly = price(prices.monthly, t.perMonth);
    const yearly = price(prices.yearly, t.perYear);
    return {
      id: item.id,
      title: priceItemTitle(item, key),
      icon: item.kind === 'package' ? 'widgets' : item.kind === 'addon' ? 'add_circle' : (PRICED_APPLICATIONS.find((application) => application.id === item.applications[0])?.icon ?? 'apps'),
      description: item.description[key],
      notYet: item.notYet,
      unit: item.unit[key],
      applications: item.kind === 'package' ? item.applications.map((id) => pricedApplicationName(id, key)) : [],
      main: monthly ?? yearly ?? price(prices.single, ''),
      other: monthly && !(prices.monthly === 0 && prices.yearly === 0) ? yearly : null,
      setup: prices.setup === null ? '' : prices.setup === 0 ? t.noSetupFee : `${t.setupFee} ${this.money(prices.setup)}`,
      tax: [prices.monthly, prices.yearly, prices.setup, prices.single].some((amount) => amount) ? this.content().tax[this.currency()][key] : '',
      parts: [
        { title: t.included, icon: 'check', tone: 'text-emerald-700', lines: item.included[key] },
        { title: t.limits, icon: 'info', tone: 'text-slate-500', lines: item.limits[key] },
        { title: t.freePart, icon: 'redeem', tone: 'text-emerald-700', lines: item.free[key] },
      ].filter((part) => part.lines.length > 0),
    };
  }

  private money(amount: number): string {
    return amount === 0 ? this.t().free : formatMoney(amount, this.currency(), this.key());
  }
}
