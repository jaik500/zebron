import { Component, computed, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../core/services/auth.service';
import { LocalizationService } from '../../core/services/localization.service';
import { CountryService } from '../../core/country/country.service';
import { SeoService } from '../../core/services/seo.service';
import { CameroonHomeText, cameroonHomeText } from './cameroon-home.i18n';

interface AppCard {
  icon: string;
  title: keyof CameroonHomeText;
  text: keyof CameroonHomeText;
}

const APPS: AppCard[] = [
  { icon: 'point_of_sale', title: 'posTitle', text: 'posText' },
  { icon: 'event_available', title: 'appointmentsTitle', text: 'appointmentsText' },
  { icon: 'mail', title: 'mailboxTitle', text: 'mailboxText' },
  { icon: 'school', title: 'learningTitle', text: 'learningText' },
  { icon: 'forum', title: 'communityTitle', text: 'communityText' },
];

const STEPS: { title: keyof CameroonHomeText; text: keyof CameroonHomeText }[] = [
  { title: 'step1Title', text: 'step1Text' },
  { title: 'step2Title', text: 'step2Text' },
  { title: 'step3Title', text: 'step3Text' },
];

const MADE_FOR: { icon: string; title: keyof CameroonHomeText; text: keyof CameroonHomeText }[] = [
  { icon: 'payments', title: 'madeFor1Title', text: 'madeFor1Text' },
  { icon: 'translate', title: 'madeFor2Title', text: 'madeFor2Text' },
  { icon: 'signal_cellular_alt', title: 'madeFor3Title', text: 'madeFor3Text' },
  { icon: 'support_agent', title: 'madeFor4Title', text: 'madeFor4Text' },
];

/**
 * Zebron's front door for Cameroon (/cm): French first, the business
 * applications and the organization application. Visitors who come in
 * here use Cameroon and French for this visit, unless they chose a country
 * or a language themselves (nothing is saved).
 */
@Component({
  selector: 'app-cameroon-home',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  template: `
    <!-- mt-16: room for the fixed site header, as on other pages -->
    <div class="mt-16 overflow-x-clip bg-white">
      <!-- Hero -->
      <section class="relative overflow-hidden bg-[#032D42] text-white">
        <div aria-hidden="true" class="flex h-1.5">
          <span class="flex-1 bg-[#007A5E]"></span>
          <span class="flex-1 bg-[#CE1126]"></span>
          <span class="flex-1 bg-[#FCD116]"></span>
        </div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-0">
          <div class="absolute -right-24 -top-16 h-72 w-72 rounded-full border-[40px] border-[#007979]/20"></div>
          <div class="absolute -bottom-32 -left-24 h-80 w-80 rounded-full border-[50px] border-[#007979]/10"></div>
        </div>

        <div class="relative mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#12BFC3]">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">location_on</mat-icon>
              {{ t().eyebrow }}
            </p>
            <!-- The global home page; it stays for this visit (cameroonFrontDoorGuard). -->
            <a
              href="/"
              (click)="goGlobal($event)"
              class="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">public</mat-icon>
              {{ t().globalLink }}
            </a>
          </div>
          <h1 class="mt-5 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">{{ t().heroTitle }}</h1>
          <p class="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">{{ t().heroText }}</p>

          <div class="mt-8 flex flex-wrap gap-3">
            <a
              routerLink="/organizations/apply"
              class="inline-flex items-center gap-2 rounded-xl bg-[#12BFC3] px-5 py-3 text-sm font-bold text-[#032D42] shadow-lg transition hover:bg-white"
            >
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">storefront</mat-icon>
              {{ t().apply }}
            </a>
            @if (signedIn()) {
              <a routerLink="/partner" class="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                {{ t().mySpace }}
              </a>
            } @else {
              <a routerLink="/login" class="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                {{ t().signIn }}
              </a>
            }
          </div>
          <p class="mt-4 max-w-xl text-sm text-white/60">{{ t().heroNote }}</p>
        </div>
      </section>

      <!-- Applications -->
      <section class="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8" aria-labelledby="cm-apps-title">
        <p class="text-xs font-bold uppercase tracking-wider text-[#007979]">{{ t().appsEyebrow }}</p>
        <h2 id="cm-apps-title" class="mt-2 text-2xl font-black text-[#032D42] sm:text-3xl">{{ t().appsTitle }}</h2>
        <p class="mt-3 max-w-2xl text-slate-600">{{ t().appsText }}</p>

        <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (app of apps; track app.title) {
            <article class="flex gap-4 rounded-2xl border border-slate-200 bg-[#E5F4F4]/50 p-5">
              <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#007979] text-white">
                <mat-icon aria-hidden="true">{{ app.icon }}</mat-icon>
              </span>
              <div class="min-w-0">
                <h3 class="font-bold text-[#032D42]">{{ t()[app.title] }}</h3>
                <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[app.text] }}</p>
              </div>
            </article>
          }
        </div>

        <h3 class="mt-10 text-sm font-bold uppercase tracking-wider text-slate-500">{{ t().forWhoTitle }}</h3>
        <ul class="mt-3 flex flex-wrap gap-2">
          @for (kind of forWho(); track kind) {
            <li class="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700">{{ kind }}</li>
          }
        </ul>
      </section>

      <!-- How it works -->
      <section class="bg-slate-50" aria-labelledby="cm-steps-title">
        <div class="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8">
          <p class="text-xs font-bold uppercase tracking-wider text-[#007979]">{{ t().stepsEyebrow }}</p>
          <h2 id="cm-steps-title" class="mt-2 text-2xl font-black text-[#032D42] sm:text-3xl">{{ t().stepsTitle }}</h2>
          <ol class="mt-8 grid gap-4 md:grid-cols-3">
            @for (step of steps; track step.title; let i = $index) {
              <li class="rounded-2xl border border-slate-200 bg-white p-5">
                <span class="flex h-9 w-9 items-center justify-center rounded-full bg-[#032D42] text-sm font-black text-white">{{ i + 1 }}</span>
                <h3 class="mt-3 font-bold text-[#032D42]">{{ t()[step.title] }}</h3>
                <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[step.text] }}</p>
              </li>
            }
          </ol>
          <a routerLink="/organizations/apply" class="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#007979] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#032D42]">
            {{ t().apply }}
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">arrow_forward</mat-icon>
          </a>
        </div>
      </section>

      <!-- Made for Cameroon -->
      <section class="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8" aria-labelledby="cm-made-title">
        <h2 id="cm-made-title" class="text-2xl font-black text-[#032D42] sm:text-3xl">{{ t().madeForTitle }}</h2>
        <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          @for (item of madeFor; track item.title) {
            <div>
              <mat-icon aria-hidden="true" class="!text-[#007979]">{{ item.icon }}</mat-icon>
              <h3 class="mt-2 font-bold text-[#032D42]">{{ t()[item.title] }}</h3>
              <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ t()[item.text] }}</p>
            </div>
          }
        </div>
      </section>

      <!-- For individuals -->
      <section class="border-y border-slate-200 bg-[#E5F4F4]/60">
        <div class="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <h2 class="text-xl font-black text-[#032D42]">{{ t().peopleTitle }}</h2>
            <p class="mt-1 text-slate-600">{{ t().peopleText }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a routerLink="/jobs" class="inline-flex items-center gap-1.5 rounded-lg border border-[#007979]/30 bg-white px-4 py-2 text-sm font-semibold text-[#007979] hover:bg-[#007979] hover:text-white">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[18px]">work</mat-icon>{{ t().jobs }}
            </a>
            <a routerLink="/courses" class="inline-flex items-center gap-1.5 rounded-lg border border-[#007979]/30 bg-white px-4 py-2 text-sm font-semibold text-[#007979] hover:bg-[#007979] hover:text-white">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[18px]">menu_book</mat-icon>{{ t().courses }}
            </a>
            <a routerLink="/blog" class="inline-flex items-center gap-1.5 rounded-lg border border-[#007979]/30 bg-white px-4 py-2 text-sm font-semibold text-[#007979] hover:bg-[#007979] hover:text-white">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[18px]">article</mat-icon>{{ t().blog }}
            </a>
          </div>
        </div>
      </section>

      <!-- Closing call to action -->
      <section class="mx-auto max-w-6xl px-5 py-14 text-center sm:px-6 lg:px-8">
        <h2 class="text-2xl font-black text-[#032D42] sm:text-3xl">{{ t().ctaTitle }}</h2>
        <p class="mx-auto mt-3 max-w-xl text-slate-600">{{ t().ctaText }}</p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a routerLink="/organizations/apply" class="inline-flex items-center gap-2 rounded-xl bg-[#007979] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#032D42]">
            {{ t().apply }}
          </a>
          <a routerLink="/contact" class="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-[#032D42] transition hover:bg-slate-50">
            {{ t().contact }}
          </a>
        </div>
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

  protected readonly apps = APPS;
  protected readonly steps = STEPS;
  protected readonly madeFor = MADE_FOR;

  /** French unless the person chose English. */
  protected readonly t = computed(() => cameroonHomeText(this.localization.language()));
  protected readonly forWho = computed(() => this.t().forWho.split('|'));
  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());

  constructor() {
    // Visitors who come in here are in Cameroon and read French, for this
    // visit, unless they chose otherwise themselves.
    this.country.useForVisit('CM');
    this.localization.useLanguageForVisit('fr');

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
}
