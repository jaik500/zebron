import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CardLanguage, PAY_LABELS, TwoNames } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { CLUB_LOOKS, EVENT_LOOKS, NEWS_LOOKS, SHELF_LOOKS, WEEKDAYS } from '../life/life-model';
import { ReportCardComponent } from '../marks/report-card.component';
import { FamilyBook, FamilyCard, PortalHome, PortalPages, PortalSource } from './portal-model';

type Page = 'home' | 'cards' | 'fees' | 'news' | 'dates' | 'clubs' | 'library' | 'more';

/**
 * The portal of one pupil, for a parent or for the pupil, made for a telephone
 * first (ZEB-EDU-ARC-002 section 10). `source` answers each page: the function
 * educorePortal, or a preview for the school. Nothing is kept on the device.
 */
@Component({
  selector: 'app-portal-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe, ReportCardComponent],
  template: `
    @if (home(); as at) {
      <header class="rounded-2xl bg-always-navy p-4 text-white print:hidden" data-testid="portal-child">
        <div class="flex items-center gap-3">
          <span class="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-always-white text-lg font-bold text-always-navy" aria-hidden="true">{{ at.name.charAt(0) }}</span>
          <div class="min-w-0"><p class="m-0 text-lg font-bold leading-tight" translate="no" data-testid="portal-name">{{ at.name }}</p>
            <p class="m-0 text-sm text-slate-200"><span translate="no">{{ at.className }} · {{ at.number }}</span></p><p class="m-0 text-xs text-slate-200" translate="no">{{ at.school.name }}@if (at.year) { · {{ at.year }} }</p></div>
        </div>
        @if (at.left) { <p class="m-0 mt-2 text-sm">{{ 'This pupil has left the school. You can read this page for 90 days after the last day.' | t }}</p> }
      </header>
    }
    @if (error()) {
      <div class="card mt-3 p-4"><p class="error" role="alert" data-testid="portal-error">{{ error() }}</p><button type="button" class="btn mt-2" (click)="show(page())">{{ 'Try again' | t }}</button></div>
    } @else if (loading()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (home(); as at) {
      <div class="mt-3 grid grid-cols-1 gap-3" data-testid="portal-page" [attr.data-page]="page()">
        @if (page() !== 'home' && page() !== 'more') { <button type="button" class="inline-flex items-center gap-1 self-start text-sm font-semibold text-brand hover:underline print:hidden" (click)="card.set(null); show(card_() ? 'cards' : 'home')"><mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">arrow_back</mat-icon>{{ 'Back' | t }}</button> }
        @switch (page()) {
          @case ('home') {
            @if (attention().length) {
              <section class="grid gap-2" [attr.aria-label]="'What needs attention' | t" data-testid="portal-attention">
                @for (item of attention(); track item.text) {
                  <button type="button" class="flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold" [class]="item.urgent ? 'border-red-200 bg-red-50 text-red-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'" (click)="show(item.page)">
                    <mat-icon class="shrink-0" aria-hidden="true">{{ item.icon }}</mat-icon><span class="min-w-0 flex-1">{{ item.text }}</span><mat-icon class="shrink-0" aria-hidden="true">chevron_right</mat-icon></button>
                }
              </section>
            }
            @if (at.pupilAccount && !at.pupilAccount.agreed) {
              <section class="card p-4 text-sm" data-testid="portal-agree">
                <h2 class="text-navy">{{ 'Your child asks for their own account' | t }}</h2>
                <p class="my-2">{{ 'The school offers pupils from 16 years a page with their results, dates, clubs and books. Fees are never shown there. Do you agree? You can take it back at any time.' | t }}</p>
                <button type="button" class="btn btn-main" (click)="agree(true)" [disabled]="busy()">{{ 'I agree' | t }}</button>
              </section>
            }
            <section class="card p-4">
              <h2 class="text-navy">{{ 'Today' | t }}</h2>
              <p class="m-0 mt-1 text-sm" data-testid="portal-today">{{ (at.today.open ? 'School is open today' : 'No school today') | t }}@if (at.today.hours; as hours) { , {{ hours.open }}–{{ hours.close }} }.
                @if (at.today.next) { {{ 'Next school day: {day}.' | t: { day: long(at.today.next) } }} }</p>
            </section>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              @if (at.rights.cards) {
                <button type="button" class="card p-4 text-left hover:border-brand" (click)="show('cards')" data-testid="portal-results">
                  <h2 class="flex items-center gap-2 text-navy"><mat-icon class="text-brand" aria-hidden="true">grading</mat-icon>{{ 'Results' | t }}</h2>
                  @if (at.card; as card) {
                    <span class="mt-1 block text-sm">{{ either(card.term) }} · {{ card.yearName }}</span><strong class="block text-2xl text-navy">{{ card.average === null ? '–' : educore.average(card.average) }} / {{ card.max }}</strong>
                    @if (card.ranked && card.rank) { <span class="block text-sm">{{ 'Rank {rank} of {count}' | t: { rank: card.rank, count: card.ranked } }}</span> }
                    @if (card.classAverage !== null) { <span class="block text-sm text-slate-600">{{ 'Average of the class: {value}' | t: { value: educore.average(card.classAverage) } }}</span> }
                  } @else { <span class="mt-1 block text-sm text-slate-600">{{ 'No report card yet.' | t }}</span> }
                </button>
              }
              @if (at.rights.fees) {
                <button type="button" class="card p-4 text-left hover:border-brand" (click)="show('fees')" data-testid="portal-fees">
                  <h2 class="flex items-center gap-2 text-navy"><mat-icon class="text-brand" aria-hidden="true">payments</mat-icon>{{ 'Fees' | t }}</h2>
                  @if (at.fees; as fees) {
                    <span class="mt-1 block text-sm">{{ 'Left to pay' | t }}</span><strong class="block text-2xl" [class]="fees.late ? 'text-red-700' : 'text-navy'">{{ educore.money(fees.left) }}</strong>
                    <span class="block text-sm text-slate-600">{{ 'Paid: {paid} of {due}' | t: { paid: educore.money(fees.paid), due: educore.money(fees.due) } }}</span>
                  } @else { <span class="mt-1 block text-sm text-slate-600">{{ 'The school has not entered its fees yet.' | t }}</span> }
                </button>
              }
            </div>
            <section class="card p-4">
              <div class="flex items-center gap-2"><h2 class="flex-1 text-navy">{{ 'Messages from the school' | t }}</h2>@if (at.newsCount) { <button type="button" class="min-h-9 text-sm font-semibold text-brand hover:underline" (click)="show('news')">{{ 'Show all ({count})' | t: { count: at.newsCount } }}</button> }</div>
              <ul class="lines text-sm" data-testid="portal-news">
                @for (item of at.news; track item.id) { <li class="py-2"><strong class="block" translate="no">@if (item.important) { <span class="text-red-700">{{ 'Important' | t }}: </span> }{{ either(item.title) }}</strong><span translate="no">{{ either(item.body) }}</span></li> }
                @empty { <li class="py-2 text-slate-600">{{ 'No message now.' | t }}</li> }
              </ul>
            </section>
            <section class="card p-4">
              <div class="flex items-center gap-2"><h2 class="flex-1 text-navy">{{ 'Next dates' | t }}</h2><button type="button" class="min-h-9 text-sm font-semibold text-brand hover:underline" (click)="show('dates')">{{ 'View calendar' | t }}</button></div>
              <ul class="lines text-sm">
                @for (item of at.dates; track $index) { <li class="py-2"><strong class="block" translate="no">{{ either(item) }}</strong>{{ days(item) }}@if (item.start) { , {{ item.start }} }</li> } @empty { <li class="py-2 text-slate-600">{{ 'No date for now.' | t }}</li> }
              </ul>
            </section>
          }
          @case ('cards') {
            @if (card(); as open) {
              <div class="flex flex-wrap items-end gap-2 print:hidden">
                <label class="field">{{ 'Language of the paper' | t }}<select [value]="language()" (change)="chosen.set($any($event.target).value)">@for (item of languages; track item.id) { <option [value]="item.id" [attr.lang]="item.id" [selected]="language() === item.id">{{ item.name }}</option> }</select></label>
                <button type="button" class="btn btn-main" (click)="print()"><mat-icon>print</mat-icon>{{ 'Print or save as PDF' | t }}</button>
              </div>
              <div class="family-card"><app-report-card [card]="open" [language]="language()" [family]="true" /></div>
            } @else {
              <h2 class="text-navy">{{ 'Report cards' | t }}</h2>
              <ul class="card lines" data-testid="portal-cards">
                @for (item of cards(); track $index) {
                  <li><button type="button" class="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-slate-50" (click)="card.set(item)"><span class="min-w-0 flex-1"><strong class="block">{{ either(item.term) }} · {{ item.yearName }}</strong><span translate="no">{{ item.className }}</span></span>
                    <strong>{{ item.average === null ? '–' : educore.average(item.average) }} / {{ item.scale.max }}</strong><mat-icon class="text-slate-400" aria-hidden="true">chevron_right</mat-icon></button></li>
                } @empty { <li class="px-4 py-3 text-sm text-slate-600">{{ 'No report card yet. The school shows it here when the term is closed.' | t }}</li> }
              </ul>
            }
          }
          @case ('fees') {
            @if (fees(); as all) {
              @if (all.fees; as sum) {
                <section class="card p-4"><h2 class="text-navy">{{ 'Fees' | t }} <span class="font-normal" translate="no">{{ sum.year }}</span></h2>
                  <dl class="m-0 mt-2 grid grid-cols-2 gap-2 text-sm"><div><dt>{{ 'Left to pay' | t }}</dt><dd class="m-0 text-xl font-bold" data-testid="fees-left">{{ educore.money(sum.left) }}</dd></div><div><dt>{{ 'Paid' | t }}</dt><dd class="m-0 text-xl font-bold text-emerald-700">{{ educore.money(sum.paid) }}</dd></div></dl>
                  @if (sum.late) { <p class="m-0 mt-2 text-sm font-semibold text-red-700">{{ '{amount} late since {day}' | t: { amount: educore.money(sum.late), day: long(sum.lateSince) } }}</p> }
                  @if (sum.discount) { <p class="m-0 mt-2 text-sm">{{ 'Discount: {amount}' | t: { amount: educore.money(sum.discount) } }}</p> }
                  <ul class="lines mt-2 text-sm">@for (line of sum.lines; track $index) { <li class="flex justify-between gap-3 py-2"><span><strong class="block" translate="no">{{ either(line) }}</strong>{{ 'Before {day}' | t: { day: educore.day(line.dueOn) } }}</span><span class="text-right">{{ educore.money(line.amount) }}<span class="block text-xs" [class]="line.left ? 'text-red-700' : 'text-emerald-700'">{{ line.left ? ('{amount} left' | t: { amount: educore.money(line.left) }) : ('Paid' | t) }}</span></span></li> }</ul>
                </section>
              } @else { <p class="card m-0 p-4 text-sm">{{ 'The school has not entered its fees yet.' | t }}</p> }
              @if (either(all.pay); as how) { <section class="card p-4 text-sm"><h2 class="text-navy">{{ 'How to pay' | t }}</h2><p class="m-0 mt-1 whitespace-pre-line" translate="no">{{ how }}</p></section> }
              <section class="card p-4"><h2 class="text-navy">{{ 'Receipts' | t }}</h2>
                <ul class="lines text-sm" data-testid="portal-receipts">@for (item of all.receipts; track item.receipt) { <li class="flex justify-between gap-3 py-2" [class.line-through]="item.cancelled"><span><strong class="block" translate="no">{{ item.receipt }}</strong>{{ educore.day(item.day) }} · {{ pay[item.method] | t }}@if (item.cancelled) { · {{ 'Cancelled' | t }} }</span><strong>{{ educore.money(item.amount) }}</strong></li> } @empty { <li class="py-2 text-slate-600">{{ 'No payment yet.' | t }}</li> }</ul>
              </section>
            }
          }
          @case ('news') {
            <h2 class="text-navy">{{ 'Messages from the school' | t }}</h2>
            @for (item of news(); track item.id) {
              <article class="card p-4 text-sm"><h3 class="m-0 flex items-center gap-2 text-base font-bold"><mat-icon class="shrink-0" [class]="item.important ? 'text-red-700' : 'text-brand'" aria-hidden="true">{{ newsLooks[item.kind].icon }}</mat-icon><span translate="no">{{ either(item.title) }}</span></h3><p class="m-0 text-xs text-slate-600">{{ long(item.from) }}</p><p class="m-0 mt-2 whitespace-pre-line" translate="no">{{ either(item.body) }}</p></article>
            } @empty { <p class="card m-0 p-4 text-sm">{{ 'No message now.' | t }}</p> }
          }
          @case ('dates') {
            @if (dates(); as all) {
              <section class="card p-4"><h2 class="text-navy">{{ 'School calendar' | t }} <span class="font-normal" translate="no">{{ all.year }}</span></h2>
                <ul class="lines text-sm">@for (item of all.dates; track $index) { <li class="flex gap-3 py-2"><mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ eventLooks[item.kind].icon }}</mat-icon><span><strong class="block" translate="no">{{ either(item) }}</strong>{{ days(item) }}@if (item.start) { , {{ item.start }}@if (item.end) { –{{ item.end }} } }@if (item.place) { · <span translate="no">{{ item.place }}</span> }</span></li> } @empty { <li class="py-2">{{ 'No date for now.' | t }}</li> }</ul></section>
              @if (all.week; as week) { <section class="card p-4"><h2 class="text-navy">{{ 'Hours' | t }}</h2><dl class="m-0 mt-1 grid gap-1 text-sm">@for (hours of week; track $index) { <div class="flex justify-between"><dt>{{ weekdays[$index] | t }}</dt><dd class="m-0">@if (hours) { {{ hours.open }}–{{ hours.close }} } @else { {{ 'Closed' | t }} }</dd></div> }</dl></section> }
            }
          }
          @case ('clubs') {
            <h2 class="text-navy">{{ 'Clubs' | t }}</h2>
            @for (club of clubs(); track club.id) {
              <article class="card p-4 text-sm"><h3 class="m-0 flex items-center gap-2 text-base font-bold"><mat-icon class="text-brand" aria-hidden="true">{{ clubLooks[club.kind].icon }}</mat-icon><span translate="no">{{ either(club) }}</span>@if (club.mine) { <span class="pill bg-emerald-100 text-emerald-900">{{ 'Member' | t }}</span> }</h3>
                <p class="m-0 mt-1 whitespace-pre-line" translate="no">{{ either(club.about) }}</p><p class="m-0 text-slate-600" translate="no">{{ [club.when, club.place, club.leaderName].filter(filled).join(' · ') }}</p>
                @if (club.free !== null && !club.mine) { <p class="m-0 font-semibold">{{ 'Places left: {count}' | t: { count: club.free } }}</p> }</article>
            } @empty { <p class="card m-0 p-4 text-sm">{{ 'No club yet.' | t }}</p> }
            @if (clubs().length) { <p class="hint m-0">{{ 'To join a club, ask the school.' | t }}</p> }
          }
          @case ('library') {
            <h2 class="text-navy">{{ 'School library' | t }}</h2>
            <ul class="card lines text-sm">
              @for (book of books(); track book.id) {
                <li class="flex items-center gap-3 px-4 py-2"><mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ shelfLooks[book.shelf].icon }}</mat-icon><span class="min-w-0 flex-1"><strong class="block" translate="no">{{ either(book) }}</strong><span class="text-xs text-slate-600">{{ shelfLooks[book.shelf].label | t }}@if (book.author) { · <span translate="no">{{ book.author }}</span> }@if (book.where) { · <span translate="no">{{ book.where }}</span> }</span></span>
                  @if (book.file) { <button type="button" class="btn" (click)="openBook(book)" [disabled]="busy()">PDF</button> } @if (book.link) { <a class="btn" [href]="book.link" target="_blank" rel="noopener noreferrer">{{ 'Open' | t }}</a> }</li>
              } @empty { <li class="px-4 py-3">{{ 'The library is still empty.' | t }}</li> }
            </ul>
          }
          @case ('more') {
            <ul class="card lines">
              @for (item of menu; track item.page) { <li><button type="button" class="flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm font-semibold hover:bg-slate-50" (click)="show(item.page)"><mat-icon class="text-brand" aria-hidden="true">{{ item.icon }}</mat-icon><span class="flex-1">{{ item.label | t }}</span><mat-icon class="text-slate-400" aria-hidden="true">chevron_right</mat-icon></button></li> }
            </ul>
            @if (either(at.contact); as text) { <section class="card p-4 text-sm" data-testid="portal-contact"><h2 class="text-navy">{{ 'Contact the school' | t }}</h2><p class="m-0 mt-1 whitespace-pre-line" translate="no">{{ text }}</p></section> }
            <section class="card p-4 text-sm" data-testid="portal-care"><h2 class="text-navy">{{ (at.kind === 'pupil' ? 'Worried about something?' : 'Worried about a child?') | t }}</h2>
              <p class="m-0 mt-1 whitespace-pre-line">@if (either(at.care); as text) { <span translate="no">{{ text }}</span> } @else { {{ 'Speak to a person you trust at the school, or to its head.' | t }} }</p>
              <p class="m-0 mt-2 font-semibold">{{ 'Is somebody in danger now? Do not write. Call the emergency services or go to people who can help.' | t }}</p></section>
            @if (at.pupilAccount?.agreed) { <section class="card p-4 text-sm"><h2 class="text-navy">{{ 'The account of your child' | t }}</h2><p class="my-2">{{ 'A parent or guardian agreed. If you take it back, the account closes at once.' | t }}</p><button type="button" class="btn btn-risk" (click)="agree(false)" [disabled]="busy()">{{ 'Take the agreement back' | t }}</button></section> }
          }
        }
      </div>
      <nav class="sticky bottom-[calc(var(--zb-app-nav-offset,0px)+0.5rem)] z-10 mt-4 flex rounded-2xl border border-slate-200 bg-white p-1 shadow-lg print:hidden" [attr.aria-label]="'School' | t" data-testid="portal-nav">
        @for (item of bar(); track item.page) {
          <button type="button" class="flex min-h-12 flex-1 flex-col items-center justify-center rounded-xl text-xs font-semibold" [class]="inBar() === item.page ? 'bg-brand-soft text-brand' : 'text-slate-600'" [attr.aria-current]="inBar() === item.page ? 'page' : null" (click)="show(item.page)"><mat-icon aria-hidden="true">{{ item.icon }}</mat-icon>{{ item.label | t }}</button>
        }
      </nav>
    }
  `,
  styles: [EDUCORE_STYLES, `
    :host { display: block; }
    .btn, .field select { min-height: 2.75rem; }
    @media print {
      ::ng-deep body:has(.family-card) *:not(:has(.family-card)):not(.family-card):not(.family-card *) { display: none !important; }
      ::ng-deep body:has(.family-card), ::ng-deep body:has(.family-card) *:has(.family-card), .family-card {
        display: block !important; position: static !important; width: auto !important; max-width: none !important; height: auto !important; min-height: 0 !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; background: #fff !important; transform: none !important;
      }
    }
  `],
})
export class PortalViewComponent {
  /** Only its formats: money, marks and dates as the whole application writes them. */
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  readonly source = input.required<PortalSource>();
  /** After a change that concerns the list of children too. */
  readonly changed = output<void>();

  protected readonly pay = PAY_LABELS;
  protected readonly newsLooks = NEWS_LOOKS;
  protected readonly eventLooks = EVENT_LOOKS;
  protected readonly clubLooks = CLUB_LOOKS;
  protected readonly shelfLooks = SHELF_LOOKS;
  protected readonly weekdays = WEEKDAYS;
  protected readonly filled = Boolean;
  /** Each in its own language. */
  protected readonly languages = [{ id: 'fr', name: 'Français' }, { id: 'en', name: 'English' }] as const;
  protected readonly menu: readonly { page: Page; label: string; icon: string }[] = [
    { page: 'news', label: 'Messages from the school', icon: 'campaign' }, { page: 'dates', label: 'School calendar', icon: 'event' }, { page: 'clubs', label: 'Clubs', icon: 'diversity_3' }, { page: 'library', label: 'School library', icon: 'local_library' },
  ];

  protected readonly page = signal<Page>('home');
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly home = signal<PortalHome | null>(null);
  protected readonly cards = signal<FamilyCard[]>([]);
  protected readonly card = signal<FamilyCard | null>(null);
  protected readonly card_ = computed(() => this.card() !== null);
  protected readonly fees = signal<PortalPages['fees'] | null>(null);
  protected readonly news = signal<PortalPages['news']['news']>([]);
  protected readonly dates = signal<PortalPages['dates'] | null>(null);
  protected readonly clubs = signal<PortalPages['clubs']['clubs']>([]);
  protected readonly books = signal<FamilyBook[]>([]);
  protected readonly chosen = signal<CardLanguage | null>(null);
  protected readonly language = computed<CardLanguage>(() => this.chosen() ?? (this.card()?.school.language === 'en' ? 'en' : 'fr'));
  private turn = 0;

  protected readonly bar = computed(() => {
    const rights = this.home()?.rights;
    return [
      { page: 'home' as Page, label: 'Home', icon: 'home' }, ...(rights?.cards ? [{ page: 'cards' as Page, label: 'Results', icon: 'grading' }] : []),
      ...(rights?.fees ? [{ page: 'fees' as Page, label: 'Fees', icon: 'payments' }] : [{ page: 'dates' as Page, label: 'Calendar', icon: 'event' }]), { page: 'more' as Page, label: 'More', icon: 'menu' },
    ];
  });
  protected readonly inBar = computed(() => (this.bar().some((item) => item.page === this.page()) ? this.page() : this.page() === 'news' ? 'home' : 'more'));
  /** Only what asks for something: fees that are late, and a report card of the last two weeks. */
  protected readonly attention = computed(() => {
    const at = this.home();
    const items: { text: string; icon: string; page: Page; urgent: boolean }[] = [];
    if (at?.fees?.late) items.push({ text: this.i18n.t('{amount} late since {day}', { amount: this.educore.money(at.fees.late), day: this.long(at.fees.lateSince) }), icon: 'error_outline', page: 'fees', urgent: true });
    if (at?.card && Date.parse(at.day) - Date.parse(at.card.shownOn) < 15 * 86_400_000) items.push({ text: this.i18n.t('New report card'), icon: 'grading', page: 'cards', urgent: false });
    return items;
  });

  constructor() {
    effect(() => {
      this.source();
      untracked(() => {
        // Another child: nothing of the one before may stay on the screen.
        this.home.set(null);
        this.card.set(null);
        this.cards.set([]);
        this.fees.set(null);
        void this.show('home');
      });
    });
  }

  protected async show(page: Page): Promise<void> {
    const turn = ++this.turn;
    const source = this.source();
    const current = () => turn === this.turn;
    this.page.set(page);
    this.card.set(null);
    this.error.set('');
    if (page === 'more' && this.home()) return this.loading.set(false);
    this.loading.set(true);
    try {
      // Always asked again: an old balance is never shown as if it were new.
      if (page === 'home' || page === 'more') { const found = await source('home'); if (current()) this.home.set(found); }
      if (page === 'cards') { const found = await source('cards'); if (current()) this.cards.set(found.cards); }
      if (page === 'fees') { const found = await source('fees'); if (current()) this.fees.set(found); }
      if (page === 'news') { const found = await source('news'); if (current()) this.news.set(found.news); }
      if (page === 'dates') { const found = await source('dates'); if (current()) this.dates.set(found); }
      if (page === 'clubs') { const found = await source('clubs'); if (current()) this.clubs.set(found.clubs); }
      if (page === 'library') { const found = await source('library'); if (current()) this.books.set(found.books); }
    } catch (error) {
      if (current()) this.error.set(this.educore.explain(error));
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
  protected async agree(agreed: boolean): Promise<void> {
    if (!agreed && !confirm(this.i18n.t('The account of your child closes at once. Continue?'))) return;
    await this.run(async () => {
      await this.source()('agree', { agreed });
      this.changed.emit();
      await this.show('home');
    });
  }
  protected async openBook(book: FamilyBook): Promise<void> {
    // Opened at once, or the browser blocks the new tab.
    const tab = window.open('', '_blank');
    await this.run(async () => {
      try {
        const { pdf } = await this.source()('file', { bookId: book.id });
        const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(pdf), (letter) => letter.charCodeAt(0))], { type: 'application/pdf' }));
        if (tab) tab.location.href = url;
      } catch (error) {
        tab?.close();
        throw error;
      }
    });
  }
  protected print(): void {
    window.print();
  }

  protected either(text: TwoNames | null | undefined): string {
    return text ? this.educore.name(text) || text.en || text.fr : '';
  }
  protected long(day: string): string {
    return day ? new Date(`${day}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  }
  protected days(item: { from: string; to: string }): string {
    return item.to !== item.from ? this.i18n.t('{from} to {to}', { from: this.long(item.from), to: this.long(item.to) }) : this.long(item.from);
  }
}
