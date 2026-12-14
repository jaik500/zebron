import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { httpsCallable } from 'firebase/functions';

import { CountryService } from '../../core/country/country.service';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { firebaseFunctions } from '../../core/services/firebase-config';
import { companyCountryOptions, defaultCompanyCountry, filterCompanies } from './company-directory';
import { CompanyPage, CompanyPageService, companyInitials } from './company-page.service';

/**
 * /companies (network plan phase 2a): every organization with a public
 * company page, one query. The Country menu opens on the visitor's country
 * (when it has companies) and filters in the browser, with no more reads. Platform administrators can rebuild the pages
 * (rebuildCompanyPages) for organizations made before company pages.
 */
@Component({
  selector: 'app-companies',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-[#032D42]">{{ 'Companies' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'Organizations on Zebron and their open jobs.' | t }}</p>
        </div>
        <div class="flex w-full flex-wrap gap-2 sm:w-auto">
        @if (countryOptions().length > 1) {
        <label class="w-full sm:w-48">
          <span class="sr-only">{{ 'Country' | t }}</span>
          <select [value]="country()" (change)="choose($any($event.target).value)" data-testid="company-country"
            class="h-10 w-full rounded-full border border-slate-300 bg-white px-4 text-sm outline-none focus:border-[#007979]">
            @for (option of countryOptions(); track option.code) {
              <option [value]="option.code" [selected]="option.code === country()">{{ option.label }}</option>
            }
          </select>
        </label>
        }
        <label class="relative w-full sm:w-72">
          <span class="sr-only">{{ 'Search companies' | t }}</span>
          <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !leading-none text-slate-400">search</mat-icon>
          <input type="search" [value]="search()" (input)="search.set($any($event.target).value)" [placeholder]="'Search companies' | t"
            class="h-10 w-full rounded-full border border-slate-300 bg-white pl-10 pr-4 text-sm outline-none focus:border-[#007979]" />
        </label>
        </div>
      </div>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (shown().length) {
        <ul class="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="company-list">
          @for (company of shown(); track company.id) {
            <li class="relative flex items-center gap-3 rounded-xl border border-[#D6E6E7] bg-white px-3 py-2.5 hover:border-[#007979]">
              <span aria-hidden="true" class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#E5F4F4] text-sm font-bold text-[#007979]">
                @if (company.logoUrl) {
                  <img [src]="company.logoUrl" alt="" loading="lazy" class="h-full w-full bg-white object-contain" />
                } @else {
                  {{ initials(company.name) }}
                }
              </span>
              <span class="min-w-0 flex-1">
                <a [routerLink]="['/companies', company.slug]" class="block truncate font-semibold text-[#032D42] after:absolute after:inset-0">{{ company.name }}</a>
                <span class="flex items-center gap-1 text-xs text-slate-500">
                  @if (company.verified) {
                    <mat-icon aria-hidden="true" class="!h-3.5 !w-3.5 !text-[14px] !leading-none text-[#007979]">verified</mat-icon>
                    <span class="sr-only">{{ 'Verified by Zebron' | t }}</span>
                  }
                  {{ company.country ? countryLabel(company.country) : '' }}
                </span>
              </span>
              <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none text-slate-400">chevron_right</mat-icon>
            </li>
          }
        </ul>
      } @else {
        <p class="mt-6 text-sm text-slate-500">{{ (search() ? 'No company matches your search.' : 'No companies yet.') | t }}</p>
      }
      @if (!loading() && country() && elsewhere()) {
        <p class="mt-3 text-sm text-slate-500">
          {{ (elsewhere() === 1 ? '1 more company in other countries.' : '{n} more companies in other countries.') | t: { n: elsewhere() } }}
          <button type="button" class="font-semibold text-[#007979] underline" (click)="choose('')">{{ 'Every country' | t }}</button>
        </p>
      }

      @if (isPlatformAdmin) {
        <p class="mt-6 text-xs text-slate-500">
          {{ 'Platform administrators:' | t }}
          <button type="button" class="font-semibold text-[#007979] underline" [disabled]="rebuilding()" (click)="rebuild()">
            {{ rebuilding() ? ('Rebuilding…' | t) : ('Rebuild company pages' | t) }}
          </button>
        </p>
      }
    </div>
  `,
})
export class CompaniesComponent {
  private readonly service = inject(CompanyPageService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly visitorCountry = inject(CountryService).country;

  protected readonly loading = signal(true);
  protected readonly rebuilding = signal(false);
  protected readonly search = signal('');
  private readonly companies = signal<CompanyPage[]>([]);
  protected readonly initials = companyInitials;

  /** The Country menu's choice; null until the person picks one ('' = every country). */
  private readonly chosen = signal<string | null>(null);
  protected readonly country = computed(() => this.chosen() ?? defaultCompanyCountry(this.companies(), this.visitorCountry()));
  protected readonly countryOptions = computed(() =>
    companyCountryOptions(this.companies(), this.visitorCountry(), this.i18n.language(), this.i18n.t('Every country')),
  );
  protected readonly shown = computed(() => filterCompanies(this.companies(), this.country(), this.search(), this.visitorCountry()));
  /** Companies matching the search outside the chosen country. */
  protected readonly elsewhere = computed(
    () => filterCompanies(this.companies(), '', this.search(), this.visitorCountry()).length - this.shown().length,
  );

  constructor() {
    void this.load();
  }

  protected get isPlatformAdmin(): boolean {
    return this.auth.isPlatformAdmin;
  }

  private async load(): Promise<void> {
    try {
      this.companies.set(await this.service.list());
    } catch (error) {
      console.error('[Companies] Load failed:', error);
    } finally {
      this.loading.set(false);
    }
  }

  protected choose(code: string): void {
    this.chosen.set(code);
  }

  protected countryLabel(code: string): string {
    return countryName(code, this.i18n.language());
  }

  protected async rebuild(): Promise<void> {
    if (this.rebuilding()) return;
    this.rebuilding.set(true);
    try {
      const result = await httpsCallable<void, { read: number; changed: number }>(firebaseFunctions, 'rebuildCompanyPages', {
        timeout: 540_000,
      })();
      this.toast.success(this.i18n.t('Company pages rebuilt: {read} organizations read, {changed} updated.', result.data));
      this.loading.set(true);
      await this.load();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      this.toast.error(message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.rebuilding.set(false);
    }
  }
}
