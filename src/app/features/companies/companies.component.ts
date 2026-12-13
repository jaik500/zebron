import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { httpsCallable } from 'firebase/functions';

import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { firebaseFunctions } from '../../core/services/firebase-config';
import { CompanyPage, CompanyPageService, companyInitials } from './company-page.service';

/**
 * /companies (network plan phase 2a): every organization with a public
 * company page, one query. Platform administrators can rebuild the pages
 * (rebuildCompanyPages) for organizations made before company pages.
 */
@Component({
  selector: 'app-companies',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-[#032D42]">{{ 'Companies' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'Organizations on Zebron and their open jobs.' | t }}</p>
        </div>
        <label class="relative w-full sm:w-72">
          <span class="sr-only">{{ 'Search companies' | t }}</span>
          <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !leading-none text-slate-400">search</mat-icon>
          <input type="search" [value]="search()" (input)="search.set($any($event.target).value)" [placeholder]="'Search companies' | t"
            class="h-10 w-full rounded-full border border-slate-300 bg-white pl-10 pr-4 text-sm outline-none focus:border-[#007979]" />
        </label>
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
                  {{ company.country ? country(company.country) : '' }}
                </span>
              </span>
              <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none text-slate-400">chevron_right</mat-icon>
            </li>
          }
        </ul>
      } @else {
        <p class="mt-6 text-sm text-slate-500">{{ (search() ? 'No company matches your search.' : 'No companies yet.') | t }}</p>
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

  protected readonly loading = signal(true);
  protected readonly rebuilding = signal(false);
  protected readonly search = signal('');
  private readonly companies = signal<CompanyPage[]>([]);
  protected readonly initials = companyInitials;

  protected readonly shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return this.companies().filter((company) => words.every((word) => company.name.toLowerCase().includes(word)));
  });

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

  protected country(code: string): string {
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
