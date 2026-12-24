import { Component, DOCUMENT, DestroyRef, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BlogPost, inReaderLanguage, orderForFrontDoor } from '../blog/blog.model';
import { I18nService } from '../../core/i18n/i18n.service';

import { AuthService } from '../../core/services/auth.service';
import { LocalizationService } from '../../core/services/localization.service';
import { CountryService } from '../../core/country/country.service';
import { SeoService } from '../../core/services/seo.service';
import { JobService } from '../../core/services/job.service';
import { ResourceService } from '../../core/services/resource.service';
import { LocationService } from '../../core/services/location.service';
import { jobCountryCode, resourceCountry } from '../../core/country/country';
import { BlogService } from '../blog/blog.service';
import { SiteStatusService } from '../../core/site-status/site-status.service';
import { CameroonHomeText, cameroonHomeText } from './cameroon-home.i18n';

/** Employers shown under "Companies hiring". */
const EMPLOYERS_SHOWN = 8;
/** Blog posts listed under "Read". */
const POSTS_SHOWN = 3;

type TextKey = keyof CameroonHomeText;

/**
 * A Zebron product line for Cameroon (Explorer). Add a line here when a new
 * one opens for Cameroon; `section` scrolls to a part of this page, `link`
 * opens a page (the global page when Cameroon has none of its own).
 * `stat` names the live number shown on the card (loadDiscover).
 */
interface ProductLine {
  key: string;
  icon: string;
  title: TextKey;
  text: TextKey;
  section?: string;
  link?: string;
  queryParams?: Record<string, string>;
  stat?: 'business' | 'jobs' | 'resources';
}

const LINES: ProductLine[] = [
  { key: 'business', icon: 'storefront', title: 'lineBusinessTitle', text: 'lineBusinessText', section: 'entreprises', stat: 'business' },
  { key: 'jobs', icon: 'work', title: 'lineJobsTitle', text: 'lineJobsText', link: '/jobs', stat: 'jobs' },
  { key: 'resources', icon: 'volunteer_activism', title: 'lineResourcesTitle', text: 'lineResourcesText', link: '/cm/ressources', stat: 'resources' },
  { key: 'learning', icon: 'school', title: 'lineLearningTitle', text: 'lineLearningText', link: '/courses' },
  { key: 'news', icon: 'article', title: 'lineNewsTitle', text: 'lineNewsText', link: '/blog' },
  { key: 'community', icon: 'forum', title: 'lineCommunityTitle', text: 'lineCommunityText', link: '/community' },
  { key: 'market', icon: 'sell', title: 'lineMarketTitle', text: 'lineMarketText', link: '/market' },
];

const APPS: { icon: string; title: TextKey; text: TextKey }[] = [
  { icon: 'point_of_sale', title: 'posTitle', text: 'posText' },
  { icon: 'event_available', title: 'appointmentsTitle', text: 'appointmentsText' },
  { icon: 'mail', title: 'mailboxTitle', text: 'mailboxText' },
  { icon: 'school', title: 'learningTitle', text: 'learningText' },
  { icon: 'forum', title: 'communityTitle', text: 'communityText' },
];

const STEPS: { title: TextKey; text: TextKey }[] = [
  { title: 'step1Title', text: 'step1Text' },
  { title: 'step2Title', text: 'step2Text' },
  { title: 'step3Title', text: 'step3Text' },
];

const MADE_FOR: { icon: string; title: TextKey; text: TextKey }[] = [
  { icon: 'payments', title: 'madeFor1Title', text: 'madeFor1Text' },
  { icon: 'translate', title: 'madeFor2Title', text: 'madeFor2Text' },
  { icon: 'signal_cellular_alt', title: 'madeFor3Title', text: 'madeFor3Text' },
  { icon: 'support_agent', title: 'madeFor4Title', text: 'madeFor4Text' },
];

/** Help and contact: Zebron's global pages (Cameroon has no pages of its own for these). */
const HELP: { icon: string; title: TextKey; text: TextKey; link: string }[] = [
  { icon: 'mail', title: 'helpContactTitle', text: 'helpContactText', link: '/contact' },
  { icon: 'quiz', title: 'helpFaqTitle', text: 'helpFaqText', link: '/faq' },
  { icon: 'support_agent', title: 'helpSupportTitle', text: 'helpSupportText', link: '/support' },
  { icon: 'info', title: 'helpAboutTitle', text: 'helpAboutText', link: '/about' },
  { icon: 'favorite', title: 'helpDonateTitle', text: 'helpDonateText', link: '/donate' },
];

/** The sections the bar under the hero jumps to. */
const NAV: { id: string; label: TextKey }[] = [
  { id: 'explorer', label: 'navExplore' },
  { id: 'entreprises', label: 'navBusiness' },
  { id: 'comment-ca-marche', label: 'navSteps' },
  { id: 'aide', label: 'navHelp' },
];

/**
 * Zebron's front door for Cameroon (/cm), French first. It presents every
 * Zebron product line for Cameroon (Explorer: business tools, jobs,
 * resources, training, news, community; more to come), then the business
 * applications as one line (Zebron pour les entreprises), then help and
 * contact. Lines without a Cameroon page of their own open the global page.
 *
 * Visitors who come in here use Cameroon and French for this visit, unless
 * they chose a country or a language themselves (nothing is saved).
 */
@Component({
  selector: 'app-cameroon-home',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  template: `
    <!-- mt-16: room for the fixed site header, as on other pages -->
    <div class="mt-16 overflow-x-clip bg-white">
      <!-- ======================= HERO ======================= -->
      <section class="relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" class="flex h-1.5">
          <span class="flex-1 bg-[#007A5E]"></span>
          <span class="flex-1 bg-[#CE1126]"></span>
          <span class="flex-1 bg-[#FCD116]"></span>
        </div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-0">
          <div class="absolute -right-24 -top-16 h-72 w-72 rounded-full border-[40px] border-brand/20"></div>
          <div class="absolute -bottom-32 -left-24 h-80 w-80 rounded-full border-[50px] border-brand/10"></div>
        </div>

        <div class="relative mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-always-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#12BFC3]">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">location_on</mat-icon>
              {{ t().eyebrow }}
            </p>
            <!-- The global home page; it stays for this visit (cameroonFrontDoorGuard). -->
            <a
              href="/"
              (click)="goGlobal($event)"
              class="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-white/75 transition hover:bg-always-white/10 hover:text-white"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">public</mat-icon>
              {{ t().globalLink }}
            </a>
          </div>
          <h1 class="mt-5 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">{{ t().heroTitle }}</h1>
          <p class="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">{{ t().heroText }}</p>

          <!-- Search: everything public on Zebron (/search), as on the home page. -->
          <form
            role="search"
            (submit)="search($event, cmSearchBox.value)"
            class="mt-8 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-1.5 shadow-xl shadow-black/20 ring-1 ring-white/10 focus-within:ring-4 focus-within:ring-[#12BFC3]/40"
          >
            <mat-icon aria-hidden="true" class="ml-2 shrink-0 !h-5 !w-5 !text-[20px] text-gray-400">search</mat-icon>
            <label for="cm-search" class="sr-only">{{ t().searchLabel }}</label>
            <input
              #cmSearchBox
              id="cm-search"
              type="search"
              autocomplete="off"
              [placeholder]="t().searchTry + ' « ' + example() + ' »'"
              class="min-w-0 flex-1 bg-transparent py-2 text-base text-navy placeholder:text-gray-400 focus:outline-none"
            />
            <button
              type="submit"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand"
            >
              <span class="hidden sm:inline">{{ t().searchButton }}</span>
              <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[18px]">arrow_forward</mat-icon>
            </button>
          </form>

          <div class="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#explorer"
              (click)="jump($event, 'explorer')"
              class="inline-flex items-center gap-2 rounded-xl bg-[#12BFC3] px-5 py-3 text-sm font-bold text-always-navy shadow-lg transition hover:bg-always-white"
            >
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">explore</mat-icon>
              {{ t().exploreCta }}
            </a>
            <a
              href="#entreprises"
              (click)="jump($event, 'entreprises')"
              class="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-always-white/10"
            >
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">storefront</mat-icon>
              {{ t().businessCta }}
            </a>
            @if (signedIn()) {
              <a routerLink="/partner" class="px-2 py-3 text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">{{ t().mySpace }}</a>
            } @else {
              <a routerLink="/login" class="px-2 py-3 text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">{{ t().signIn }}</a>
            }
          </div>
        </div>
      </section>

      <!-- ======================= SECTION BAR =======================
           Stays under the site header (56px) while scrolling. -->
      <nav class="sticky top-14 z-30 border-b border-slate-200 bg-white/95 backdrop-blur" [attr.aria-label]="t().navLabel">
        <div class="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 sm:px-4 lg:px-6 [scrollbar-width:none]">
          @for (item of nav; track item.id) {
            <a
              [href]="'#' + item.id"
              (click)="jump($event, item.id)"
              class="shrink-0 border-b-2 px-3 py-3 text-sm font-semibold transition"
              [class]="active() === item.id ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:text-navy'"
              [attr.aria-current]="active() === item.id ? 'true' : null"
            >{{ t()[item.label] }}</a>
          }
        </div>
      </nav>

      <!-- ======================= EXPLORER: every product line ======================= -->
      <section id="explorer" class="scroll-mt-32 mx-auto max-w-6xl px-5 py-12 sm:px-6 lg:px-8" aria-labelledby="cm-explore-title">
        <p class="text-xs font-bold uppercase tracking-wider text-brand">{{ t().exploreEyebrow }}</p>
        <h2 id="cm-explore-title" class="mt-2 text-2xl font-black text-navy sm:text-3xl">{{ t().exploreTitle }}</h2>
        <p class="mt-2 max-w-2xl text-slate-600">{{ t().exploreText }}</p>

        <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (line of lines; track line.key) {
            <a
              [routerLink]="line.link ?? null"
              [queryParams]="line.queryParams ?? null"
              [attr.href]="line.section ? '#' + line.section : null"
              (click)="line.section && jump($event, line.section)"
              class="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
            >
              <span class="flex items-center gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                  <mat-icon aria-hidden="true">{{ line.icon }}</mat-icon>
                </span>
                <span class="text-lg font-black leading-tight text-navy">{{ t()[line.title] }}</span>
              </span>
              <span class="mt-3 text-sm leading-relaxed text-slate-600">{{ t()[line.text] }}</span>
              <span class="mt-auto flex items-end justify-between gap-2 pt-4">
                <span class="text-sm text-slate-600">
                  @switch (line.stat) {
                    @case ('business') {
                      <span class="font-bold text-navy">{{ t().lineBusinessStat }}</span>
                    }
                    @case ('jobs') {
                      @if (discoverLoading()) {
                        {{ t().loading }}
                      } @else if (jobCount()) {
                        <span class="text-xl font-black tabular-nums text-navy">{{ formatNumber(jobCount()) }}</span> {{ jobCount() === 1 ? t().jobUnit : t().jobsUnit }}
                      }
                    }
                    @case ('resources') {
                      @if (discoverLoading()) {
                        {{ t().loading }}
                      } @else if (resourceCount()) {
                        <span class="text-xl font-black tabular-nums text-navy">{{ formatNumber(resourceCount()) }}</span> {{ t().resourcesUnit }}
                      } @else {
                        <span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{{ t().soon }} {{ t().resourcesUnit }}</span>
                      }
                    }
                  }
                </span>
                <span class="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand">
                  {{ t().open }}
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] transition-transform group-hover:translate-x-0.5">arrow_forward</mat-icon>
                </span>
              </span>
            </a>
          }
        </div>

        <!-- Zebron Kids: the children's games (/kids, /cm/jeux). -->
        <a
          routerLink="/cm/jeux"
          class="group mt-4 flex flex-col gap-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-5 transition hover:border-brand sm:flex-row sm:items-center"
        >
          <span aria-hidden="true" class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-3xl">🥭</span>
          <span class="min-w-0 flex-1">
            <span class="block text-lg font-black text-navy">{{ t().kidsTitle }}</span>
            <span class="mt-1 block text-sm leading-relaxed text-slate-600">{{ t().kidsText }}</span>
          </span>
          <span class="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-brand px-4 py-2 text-sm font-bold text-white transition group-hover:bg-navy sm:self-auto">
            {{ t().kidsLink }}
            <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[18px]">arrow_forward</mat-icon>
          </span>
        </a>

        <!-- Read, and the companies hiring: the latest from two lines. -->
        <div class="mt-6 grid gap-4 lg:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-black text-navy">{{ postsForCameroon() ? t().readTitleCameroon : t().readTitleLatest }}</h3>
              <a routerLink="/blog" class="text-sm font-bold text-brand hover:underline">{{ t().seeAll }}</a>
            </div>
            @if (discoverLoading()) {
              <p class="mt-3 text-sm text-slate-600">{{ t().loading }}</p>
            } @else if (posts().length) {
              <ul class="mt-2 divide-y divide-slate-200">
                @for (post of posts(); track post.id) {
                  <li>
                    <a [routerLink]="['/blog', post.id]" class="flex items-center justify-between gap-3 py-2.5 text-sm font-semibold text-navy hover:text-brand">
                      <span class="min-w-0">{{ post.title }}</span>
                      <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-[16px] text-slate-400">chevron_right</mat-icon>
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-3 text-sm text-slate-600">{{ t().blogEmpty }}</p>
            }
          </div>

          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-black text-navy">{{ t().employersTitle }}</h3>
              <a routerLink="/jobs" class="text-sm font-bold text-brand hover:underline">{{ t().seeAll }}</a>
            </div>
            @if (discoverLoading()) {
              <p class="mt-3 text-sm text-slate-600">{{ t().loading }}</p>
            } @else if (employers().length) {
              <!-- Each opens the employer's company page, or the job board searched for it. -->
              <div class="mt-3 flex flex-wrap gap-2">
                @for (employer of employers(); track employer.name) {
                  <a [routerLink]="employer.organizationId ? ['/companies', employer.organizationId] : '/jobs'" [queryParams]="employer.organizationId ? null : { q: employer.name }" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-navy transition hover:border-brand hover:text-brand">
                    {{ employer.name }}
                    <span class="rounded-full bg-brand-soft px-1.5 text-xs font-bold tabular-nums text-brand">{{ employer.count }}</span>
                  </a>
                }
              </div>
            } @else {
              <p class="mt-3 text-sm text-slate-600">{{ t().employersEmpty }}</p>
            }
          </div>
        </div>
      </section>

      <!-- ======================= ZEBRON POUR LES ENTREPRISES (one product line) ======================= -->
      <section id="entreprises" class="scroll-mt-32 border-t border-slate-200 bg-brand-soft/50" aria-labelledby="cm-business-title">
        <div class="mx-auto max-w-6xl px-5 py-12 sm:px-6 lg:px-8">
          <div class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-brand">{{ t().businessEyebrow }}</p>
              <h2 id="cm-business-title" class="mt-2 text-2xl font-black text-navy sm:text-3xl">{{ t().businessTitle }}</h2>
              <p class="mt-2 max-w-2xl text-slate-600">{{ t().businessText }}</p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-3">
              <!-- Only once an administrator has published prices. -->
              @if (siteStatus.pricesPublished()) {
                <a routerLink="/pricing" class="inline-flex items-center gap-2 rounded-xl border border-brand px-5 py-3 text-sm font-bold text-brand transition hover:bg-brand hover:text-white" data-testid="cm-prices">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">sell</mat-icon>
                  {{ t().prices }}
                </a>
              }
              <a routerLink="/organizations/apply" class="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-navy">
                {{ t().apply }}
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">arrow_forward</mat-icon>
              </a>
            </div>
          </div>

          <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (app of apps; track app.title) {
              <article class="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <mat-icon aria-hidden="true">{{ app.icon }}</mat-icon>
                </span>
                <div class="min-w-0">
                  <h3 class="font-bold text-navy">{{ t()[app.title] }}</h3>
                  <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[app.text] }}</p>
                </div>
              </article>
            }
          </div>

          <h3 class="mt-8 text-sm font-bold uppercase tracking-wider text-slate-500">{{ t().forWhoTitle }}</h3>
          <ul class="mt-3 flex flex-wrap gap-2">
            @for (kind of forWho(); track kind) {
              <li class="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700">{{ kind }}</li>
            }
          </ul>

          <!-- How it works -->
          <div id="comment-ca-marche" class="scroll-mt-32 mt-12">
            <p class="text-xs font-bold uppercase tracking-wider text-brand">{{ t().stepsEyebrow }}</p>
            <h3 class="mt-2 text-xl font-black text-navy sm:text-2xl">{{ t().stepsTitle }}</h3>
            <ol class="mt-6 grid gap-4 md:grid-cols-3">
              @for (step of steps; track step.title; let i = $index) {
                <li class="rounded-2xl border border-slate-200 bg-white p-5">
                  <span class="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-black text-white">{{ i + 1 }}</span>
                  <h4 class="mt-3 font-bold text-navy">{{ t()[step.title] }}</h4>
                  <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[step.text] }}</p>
                </li>
              }
            </ol>
            <p class="mt-4 text-sm text-slate-600">{{ t().heroNote }}</p>
          </div>

          <!-- Made for Cameroon -->
          <div class="mt-12">
            <h3 class="text-xl font-black text-navy sm:text-2xl">{{ t().madeForTitle }}</h3>
            <div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              @for (item of madeFor; track item.title) {
                <div>
                  <mat-icon aria-hidden="true" class="!text-brand">{{ item.icon }}</mat-icon>
                  <h4 class="mt-2 font-bold text-navy">{{ t()[item.title] }}</h4>
                  <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[item.text] }}</p>
                </div>
              }
            </div>
          </div>
        </div>
      </section>

      <!-- ======================= HELP AND CONTACT (global pages) ======================= -->
      <section id="aide" class="scroll-mt-32 mx-auto max-w-6xl px-5 py-12 sm:px-6 lg:px-8" aria-labelledby="cm-help-title">
        <p class="text-xs font-bold uppercase tracking-wider text-brand">{{ t().helpEyebrow }}</p>
        <h2 id="cm-help-title" class="mt-2 text-2xl font-black text-navy sm:text-3xl">{{ t().helpTitle }}</h2>
        <div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          @for (item of help; track item.link) {
            <a [routerLink]="item.link" class="group flex gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand hover:bg-brand-faint lg:flex-col">
              <mat-icon aria-hidden="true" class="shrink-0 !text-brand">{{ item.icon }}</mat-icon>
              <span class="min-w-0">
                <span class="block font-bold text-navy group-hover:text-brand">{{ t()[item.title] }}</span>
                <span class="mt-0.5 block text-sm text-slate-600">{{ t()[item.text] }}</span>
              </span>
            </a>
          }
        </div>
        <a
          href="/"
          (click)="goGlobal($event)"
          class="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand hover:underline"
        >
          <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">public</mat-icon>
          {{ t().globalLink }}
        </a>
      </section>
    </div>
  `,
})
export class CameroonHomeComponent {
  private readonly localization = inject(LocalizationService);
  private readonly auth = inject(AuthService);
  private readonly seo = inject(SeoService);
  private readonly country = inject(CountryService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly jobService = inject(JobService);
  private readonly resourceService = inject(ResourceService);
  private readonly locationService = inject(LocationService);
  private readonly blogService = inject(BlogService);
  protected readonly siteStatus = inject(SiteStatusService);

  // Live numbers and lists (loaded in the browser)
  protected readonly discoverLoading = signal(true);
  protected readonly jobCount = signal(0);
  protected readonly resourceCount = signal(0);
  protected readonly employers = signal<{ name: string; count: number; organizationId?: string }[]>([]);
  /** Public posts as loaded, every language. */
  private readonly allPosts = signal<BlogPost[]>([]);
  private readonly i18n = inject(I18nService);
  /**
   * Posts shown in Cameroon, each once in the reader's language: those set
   * for Cameroon first, then the latest for everyone (orderForFrontDoor).
   */
  private readonly chosenPosts = computed(() => orderForFrontDoor(inReaderLanguage(this.allPosts(), this.i18n.language()), 'cm'));
  protected readonly posts = computed(() => this.chosenPosts().slice(0, POSTS_SHOWN).map((post) => ({ id: post.id, title: post.title })));
  /** The first post is set for Cameroon (otherwise there are none, and these are the latest for everyone). */
  protected readonly postsForCameroon = computed(() => !!this.chosenPosts()[0]?.countries?.includes('CM'));

  /** The section in view, underlined in the section bar. */
  protected readonly active = signal('explorer');

  protected readonly lines = LINES;
  protected readonly apps = APPS;
  protected readonly steps = STEPS;
  protected readonly madeFor = MADE_FOR;
  protected readonly help = HELP;
  protected readonly nav = NAV;

  /** French unless the person chose English. */
  protected readonly t = computed(() => cameroonHomeText(this.localization.language()));

  private readonly exampleIndex = signal(0);
  /** The search box's current example, in the reader's language. */
  protected readonly example = computed(() => {
    const examples = this.t().searchExamples.split('|');
    return examples[this.exampleIndex() % examples.length];
  });

  /** Search: the same as the home page (/search?q=…). */
  protected search(event: Event, text: string): void {
    event.preventDefault();
    const q = text.trim();
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }
  protected readonly forWho = computed(() => this.t().forWho.split('|'));
  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());

  constructor() {
    // Visitors who come in here are in Cameroon and read French, for this
    // visit, unless they chose otherwise themselves.
    this.country.useForVisit('CM');
    this.localization.useLanguageForVisit('fr');

    afterNextRender(() => {
      void this.loadDiscover();
      this.watchSections();

      // The search box's example changes every few seconds (as on the home page).
      let index = 0;
      const timer = window.setInterval(() => {
        index++;
        this.exampleIndex.set(index);
      }, 2800);
      this.destroyRef.onDestroy(() => window.clearInterval(timer));
    });

    effect(() => {
      const text = this.t();
      this.seo.setPage({
        title: text.seoTitle,
        description: text.seoDescription,
        path: '/cm',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: text.seoTitle,
          description: text.seoDescription,
          url: 'https://zebron.org/cm',
          inLanguage: this.localization.language().startsWith('en') ? 'en' : 'fr',
          about: { '@type': 'Country', name: 'Cameroun' },
        },
      });
    });
  }

  /** "Zebron international": the global home page, kept for this visit. */
  protected goGlobal(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    this.country.stayOnGlobalHome();
    void this.router.navigateByUrl('/');
  }

  /**
   * Scroll to a section of this page (scroll-mt-32 leaves room for the site
   * header and the section bar). A plain "#id" link would leave /cm: the
   * site's base address is "/".
   */
  protected jump(event: Event, id: string): void {
    event.preventDefault();
    const target = this.document.getElementById(id);
    if (!target) return;
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    this.active.set(id);
  }

  protected formatNumber(value: number): string {
    return value.toLocaleString(this.localization.language()?.startsWith('en') ? 'en-US' : 'fr-FR');
  }

  /** Underline the section in view in the section bar. */
  private watchSections(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) this.active.set(visible[0].target.id);
      },
      // The band just under the header and the section bar.
      { rootMargin: '-130px 0px -60% 0px' },
    );
    for (const item of NAV) {
      const element = this.document.getElementById(item.id);
      if (element) observer.observe(element);
    }
  }

  /**
   * Live numbers and lists: Cameroon jobs and the companies hiring,
   * Cameroonian resources, and articles for Cameroon. Each part fails on
   * its own (the card says so) and never blocks the page.
   */
  private async loadDiscover(): Promise<void> {
    const [jobs, resources, places, posts] = await Promise.allSettled([
      this.jobService.getActiveJobs(),
      this.resourceService.getPublishedResources(),
      this.locationService.getAllLocations(),
      this.blogService.listPublished({ section: 'public', organizationId: null, basePath: '/blog' }),
    ]);

    if (jobs.status === 'fulfilled') {
      const inCameroon = jobs.value.filter((job) => jobCountryCode(job.location) === 'CM');
      this.jobCount.set(inCameroon.length);
      const byEmployer = new Map<string, { count: number; organizationId?: string }>();
      for (const job of inCameroon) {
        const name = job.organizationName?.trim();
        if (!name) continue;
        const entry = byEmployer.get(name) ?? { count: 0 };
        entry.count++;
        entry.organizationId ??= job.organizationId || undefined;
        byEmployer.set(name, entry);
      }
      this.employers.set(
        [...byEmployer.entries()]
          .map(([name, entry]) => ({ name, ...entry }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
          .slice(0, EMPLOYERS_SHOWN),
      );
    }

    if (resources.status === 'fulfilled') {
      const placeById = new Map((places.status === 'fulfilled' ? places.value : []).map((place) => [place.id ?? '', place]));
      this.resourceCount.set(
        resources.value.filter(
          (resource) => resourceCountry(resource, resource.locationId ? placeById.get(resource.locationId) : null) === 'CM',
        ).length,
      );
    }

    if (posts.status === 'fulfilled') {
      this.allPosts.set(posts.value);
    }

    this.discoverLoading.set(false);
  }
}
