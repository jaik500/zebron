import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { Job } from '../../core/models/job.model';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { CompanyPage, CompanyPageService, companyInitials } from './company-page.service';

/**
 * /companies/:key (network plan phase 2a): a company's public page, from
 * companyPages/{organizationId}: logo, name, Verified, country, website,
 * about, and its open jobs on the Zebron job board. :key is the slug, or the
 * organization id (job pages link by id).
 */
@Component({
  selector: 'app-company-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto w-full max-w-4xl px-3 py-4 sm:px-6 sm:py-6">
      <a routerLink="/companies" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base !leading-none">arrow_back</mat-icon>{{ 'Companies' | t }}
      </a>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (company(); as current) {
        <section class="mt-3 overflow-hidden rounded-2xl border border-[#D6E6E7] bg-white">
          <div class="h-16 bg-linear-to-r from-[#00686A] via-[#007979] to-[#0A8C86] sm:h-24" aria-hidden="true"></div>
          <div class="px-4 pb-4 sm:px-6">
            <div class="-mt-8 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#E5F4F4] text-xl font-bold text-[#007979] shadow-sm sm:-mt-10 sm:h-20 sm:w-20">
              @if (current.logoUrl) {
                <img [src]="current.logoUrl" alt="" class="h-full w-full bg-white object-contain" />
              } @else {
                {{ initials(current.name) }}
              }
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <h1 class="text-xl font-semibold text-[#032D42] sm:text-2xl">{{ current.name }}</h1>
              @if (current.verified) {
                <span class="inline-flex items-center gap-0.5 rounded-full bg-[#E5F4F4] px-2 py-0.5 text-xs font-semibold text-[#007979]" data-testid="company-verified">
                  <mat-icon aria-hidden="true" class="!h-3.5 !w-3.5 !text-[14px] !leading-none">verified</mat-icon>{{ 'Verified by Zebron' | t }}
                </span>
              }
            </div>
            <p class="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
              @if (current.country) {
                <span>{{ country(current.country) }}</span>
                <span aria-hidden="true">·</span>
              }
              <span>{{ (jobs().length === 1 ? '{n} open job' : '{n} open jobs') | t: { n: jobs().length } }}</span>
            </p>
            @if (current.website) {
              <a [href]="current.website" target="_blank" rel="noopener noreferrer nofollow"
                class="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 px-4 text-sm font-semibold text-[#007979] hover:bg-teal-50">
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">language</mat-icon>{{ 'Website' | t }}
              </a>
            }
          </div>
        </section>

        @if (current.description) {
          <section class="mt-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6">
            <h2 class="text-base font-semibold text-[#032D42]">{{ 'About' | t }}</h2>
            <p class="mt-2 whitespace-pre-line text-sm text-[#32505A]">{{ current.description }}</p>
          </section>
        }

        <section class="mt-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6" data-testid="company-jobs">
          <h2 class="text-base font-semibold text-[#032D42]">{{ 'Open jobs' | t }}</h2>
          @if (jobs().length) {
            <ul class="mt-2 divide-y divide-slate-100">
              @for (job of jobs(); track job.id) {
                <li>
                  <a [routerLink]="['/jobs', job.id]" class="flex items-center gap-3 py-3 hover:text-[#007979]">
                    <span class="min-w-0 flex-1">
                      <span class="block font-semibold text-[#032D42]">{{ job.title }}</span>
                      <span class="block text-xs text-slate-500">{{ jobLine(job) }}</span>
                    </span>
                    <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none text-slate-400">chevron_right</mat-icon>
                  </a>
                </li>
              }
            </ul>
          } @else {
            <p class="mt-2 text-sm text-slate-500">{{ 'No open jobs right now.' | t }}</p>
          }
        </section>
      } @else {
        <section class="mt-4 rounded-2xl border border-[#D6E6E7] bg-white p-6 text-center">
          <h1 class="text-lg font-semibold text-[#032D42]">{{ 'Company not found' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'This company has no page on Zebron, or it is not public.' | t }}</p>
          <a routerLink="/companies" class="mt-3 inline-block text-sm font-semibold text-[#007979] hover:underline">{{ 'See all companies' | t }}</a>
        </section>
      }
    </div>
  `,
})
export class CompanyPageComponent {
  /** Route parameter: slug or organization id. */
  readonly key = input.required<string>();

  private readonly service = inject(CompanyPageService);
  private readonly i18n = inject(I18nService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly loading = signal(true);
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly initials = companyInitials;

  constructor() {
    effect(() => void this.load(this.key()));
  }

  private async load(key: string): Promise<void> {
    this.loading.set(true);
    try {
      const company = await this.service.find(key);
      this.company.set(company);
      this.jobs.set(company ? await this.service.openJobs(company.organizationIds) : []);
      if (company) this.pageTitle.setDocumentTitle(company.name);
    } catch (error) {
      console.error('[Company page] Load failed:', error);
      this.company.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  protected country(code: string): string {
    return countryName(code, this.i18n.language());
  }

  protected jobLine(job: Job): string {
    const place = [job.location?.city, job.location?.country].filter(Boolean).join(', ');
    return [place, job.workArrangement, job.employmentType].filter(Boolean).join(' · ');
  }
}
