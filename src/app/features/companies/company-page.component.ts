import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { Job } from '../../core/models/job.model';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RatingComponent } from '../../shared/reviews/rating.component';
import { Rating } from '../../shared/reviews/review.model';
import { MarketForSaleComponent } from '../market/market-for-sale.component';
import { PageTitleService } from '../../core/services/page-title.service';
import { AuthService } from '../../core/services/auth.service';
import { CommunityPost } from '../community/models/community-post.model';
import { plainPostText } from '../community/post-text';
import { CompanyFollowService, CompanyPage, CompanyPageService, companyInitials } from './company-page.service';

/**
 * /companies/:key (network plan phase 2a): a company's public page, from
 * companyPages/{organizationId}: logo, name, Verified, country, website,
 * about, and its open jobs on the Zebron job board. :key is the slug, or the
 * organization id (job pages link by id).
 */
@Component({
  selector: 'app-company-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, MatIconModule, MatMenuModule, TranslatePipe, MarketForSaleComponent, RatingComponent],
  template: `
    <div class="mx-auto mt-16 w-full max-w-4xl px-3 py-4 sm:px-6 sm:py-6">
      <a routerLink="/companies" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base !leading-none">arrow_back</mat-icon>{{ 'Companies' | t }}
      </a>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (company(); as current) {
        <section class="mt-3 overflow-hidden rounded-2xl border border-brand-line-soft bg-white">
          <div class="h-16 bg-linear-to-r from-brand-dark via-brand to-brand sm:h-24" aria-hidden="true"></div>
          <div class="px-4 pb-4 sm:px-6">
            <div class="-mt-8 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-brand-soft text-xl font-bold text-brand shadow-sm sm:-mt-10 sm:h-20 sm:w-20">
              @if (current.logoUrl) {
                <img [src]="current.logoUrl" alt="" class="h-full w-full bg-white object-contain" />
              } @else {
                {{ initials(current.name) }}
              }
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <h1 class="text-xl font-semibold text-navy sm:text-2xl">{{ current.name }}</h1>
              @if (current.verified) {
                <span class="inline-flex items-center gap-0.5 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand" data-testid="company-verified">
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
              <span aria-hidden="true">·</span>
              <span data-testid="company-followers">{{ (followers() === 1 ? '{n} follower' : '{n} followers') | t: { n: followers() } }}</span>
              @if (rating(); as stars) {
                <span aria-hidden="true">·</span>
                <a [routerLink]="['/market/company', current.slug]" fragment="reviews-place" class="hover:underline" data-testid="company-rating"><app-rating [rating]="stars" /></a>
              }
            </p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button type="button" (click)="toggleFollow(current)" [disabled]="following() === null || saving()" data-testid="company-follow"
                [class]="following() ? 'inline-flex h-9 items-center gap-1.5 rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-teal-50 disabled:opacity-60' : 'inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60'">
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">{{ following() ? 'check' : 'add' }}</mat-icon>{{ (following() ? 'Following' : 'Follow') | t }}
              </button>
              @if (current.website) {
                <a [href]="current.website" target="_blank" rel="noopener noreferrer nofollow"
                  class="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 px-4 text-sm font-semibold text-brand hover:bg-teal-50">
                  <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">language</mat-icon>{{ 'Website' | t }}
                </a>
              }
              <!-- Owners and administrators of the organization: manage the page and its jobs. -->
              @if (managedId(); as organizationId) {
                <button type="button" [matMenuTriggerFor]="manageMenu" data-testid="company-manage"
                  class="inline-flex h-9 items-center gap-1.5 rounded-full border border-brand bg-brand-soft px-4 text-sm font-semibold text-brand hover:bg-teal-100">
                  <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] !leading-none">settings</mat-icon>{{ 'Manage page' | t }}
                </button>
                <mat-menu #manageMenu="matMenu">
                  <a mat-menu-item [routerLink]="['/companies', current.slug, 'jobs', 'new']"><mat-icon aria-hidden="true">add</mat-icon><span>{{ 'Post a job' | t }}</span></a>
                  <a mat-menu-item [routerLink]="['/companies', current.slug, 'jobs']"><mat-icon aria-hidden="true">work</mat-icon><span>{{ 'Manage jobs' | t }}</span></a>
                  <a mat-menu-item routerLink="/community" [queryParams]="{ postAs: organizationId }"><mat-icon aria-hidden="true">edit_note</mat-icon><span>{{ 'Post as the company' | t }}</span></a>
                  <a mat-menu-item [routerLink]="['/partner/org', organizationId, 'settings']"><mat-icon aria-hidden="true">edit</mat-icon><span>{{ 'Edit details' | t }}</span></a>
                  <a mat-menu-item [routerLink]="['/partner/org', organizationId, 'settings']" [queryParams]="{ section: 'appearance' }"><mat-icon aria-hidden="true">image</mat-icon><span>{{ 'Change logo' | t }}</span></a>
                </mat-menu>
              }
            </div>
          </div>
        </section>

        @if (current.description) {
          <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
            <h2 class="text-base font-semibold text-navy">{{ 'About' | t }}</h2>
            <p class="mt-2 whitespace-pre-line text-sm text-ink">{{ current.description }}</p>
          </section>
        }

        @if (signedIn()) {
          <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="company-posts">
            <h2 class="text-base font-semibold text-navy">{{ 'Posts' | t }}</h2>
            @if (posts().length) {
              <ul class="mt-2 divide-y divide-slate-100">
                @for (post of posts(); track post.id) {
                  <li>
                    <a [routerLink]="['/community/post', post.id]" class="block py-3 hover:text-brand">
                      <span class="block font-semibold text-navy">{{ post.title }}</span>
                      <span class="mt-0.5 line-clamp-2 block text-sm text-ink">{{ plainPostText(post) }}</span>
                      @if (post.createdAt) {
                        <span class="mt-0.5 block text-xs text-slate-500">{{ post.createdAt.toDate() | date: 'mediumDate' }}</span>
                      }
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-2 text-sm text-slate-500">{{ 'No posts yet.' | t }}</p>
            }
          </section>
        }

        <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="company-jobs">
          <h2 class="text-base font-semibold text-navy">{{ 'Open jobs' | t }}</h2>
          @if (jobs().length) {
            <ul class="mt-2 divide-y divide-slate-100">
              @for (job of jobs(); track job.id) {
                <li>
                  <a [routerLink]="['/jobs', job.id]" class="flex items-center gap-3 py-3 hover:text-brand">
                    <span class="min-w-0 flex-1">
                      <span class="block font-semibold text-navy">{{ job.title }}</span>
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

        <!-- Market: items sold under this company page (loads, and reads, only when scrolled to). -->
        @defer (on viewport) {
          <app-market-for-sale kind="company" [key]="current.slug" boxClass="mt-4 block rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" />
        } @placeholder {
          <div class="h-px"></div>
        }
      } @else {
        <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-6 text-center">
          <h1 class="text-lg font-semibold text-navy">{{ 'Company not found' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'This company has no page on Zebron, or it is not public.' | t }}</p>
          <a routerLink="/companies" class="mt-3 inline-block text-sm font-semibold text-brand hover:underline">{{ 'See all companies' | t }}</a>
          <p class="mt-4 text-sm text-slate-500">
            {{ 'Is this your company?' | t }}
            <a routerLink="/organizations/apply" class="font-semibold text-brand hover:underline" data-testid="company-claim">{{ 'Apply to bring it onto Zebron' | t }}</a>
          </p>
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
  private readonly follows = inject(CompanyFollowService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);

  protected readonly loading = signal(true);
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly initials = companyInitials;
  protected readonly followers = signal(0);
  /** From buyers on Market. */
  protected readonly rating = signal<Rating | undefined>(undefined);
  /** null while unknown. */
  protected readonly following = signal<boolean | null>(null);
  protected readonly saving = signal(false);
  protected readonly posts = signal<CommunityPost[]>([]);
  protected readonly plainPostText = plainPostText;
  /** The organization the visitor administers for this company (Manage page), or null. */
  protected readonly managedId = signal<string | null>(null);
  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? null);
  protected readonly signedIn = computed(() => this.uid() !== null);

  constructor() {
    effect(() => void this.load(this.key()));
    // Follow state and posts need the sign-in, which may come after the page.
    effect(() => {
      const uid = this.uid();
      const company = this.company();
      untracked(() => void this.loadMine(uid, company));
    });
  }

  private async loadMine(uid: string | null, company: CompanyPage | null): Promise<void> {
    if (!company) return;
    if (!uid) {
      this.following.set(false);
      this.posts.set([]);
      this.managedId.set(null);
      return;
    }
    void this.follows.managedOrganization(company).then((id: string | null) => this.managedId.set(id)).catch(() => this.managedId.set(null));
    const [following, posts] = await Promise.all([
      this.follows.isFollowing(uid, company.slug),
      this.follows.posts(company.slug).catch((error) => {
        console.error('[Company page] Posts failed:', error);
        return [] as CommunityPost[];
      }),
    ]);
    this.following.set(following);
    this.posts.set(posts);
  }

  protected async toggleFollow(company: CompanyPage): Promise<void> {
    const uid = this.uid();
    if (!uid) {
      await this.router.navigate(['/login']);
      return;
    }
    const follow = !this.following();
    this.saving.set(true);
    try {
      await this.follows.setFollowing(uid, company.slug, follow);
      this.following.set(follow);
      // The stored count catches up a moment later; show it at once.
      this.followers.update((n) => Math.max(0, n + (follow ? 1 : -1)));
    } catch (error) {
      console.error('[Company page] Follow failed:', error);
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  private async load(key: string): Promise<void> {
    this.loading.set(true);
    try {
      const company = await this.service.find(key);
      this.company.set(company);
      const [jobs, stats] = company
        ? await Promise.all([
            this.service.openJobs(company.organizationIds),
            this.follows.stats(company.slug).catch(() => ({ followers: 0, rating: undefined })),
          ])
        : [[] as Job[], { followers: 0, rating: undefined }];
      this.jobs.set(jobs);
      this.followers.set(stats.followers);
      this.rating.set(stats.rating);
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
