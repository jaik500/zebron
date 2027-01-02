import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PartnerAccessService } from '../../../core/services/partner-access.service';
import { PartnerOrganizationContextService } from '../../../core/services/partner-organization-context.service';
import { AboutService } from '../../about/about.service';
import { CardState, MAY, PAY_LABELS, Role, currentTerm, dayTotals, levelsOf, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { Announcement, CLUB_LOOKS, Club, EMPTY_CALENDAR, NEWS_LOOKS, SHELF_LOOKS, SHELVES, SchoolCalendar, clockInCameroon, datesFrom, todayAt } from '../life/life-model';
import { ClassSummary, FeesSummary, HomeWidget, WIDGET_INFO, WidgetType, placeInYear, schoolResults } from './home-model';
import { SchoolDrawingComponent } from './school-drawing.component';

const HOUR = 3_600_000;

const PORTALS = [
  { key: 'parents', kind: 'parent', label: 'Parent portal', text: 'Report cards, fees and news of their child', icon: 'family_restroom', color: '#0b57a4' },
  { key: 'pupils', kind: 'pupil', label: 'Student portal', text: 'Their results, dates, clubs and books', icon: 'school', color: '#6b2fa8' },
] as const;
/** Where a card leads; `section`: the part of the page About our school to open. */
interface Way { path: string[]; fragment?: string; query?: Record<string, string> }

/**
 * One block of the school home. It reads its own data when it comes into view,
 * with the rights of the person. Without data the office sees what is missing;
 * for everybody else the block goes away (`empty`).
 */
@Component({
  selector: 'app-home-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, SchoolDrawingComponent],
  template: `
    @if (widget().type === 'welcome') {
      <section class="flex h-full flex-col overflow-hidden rounded-2xl text-white md:min-h-52 md:flex-row" style="background: linear-gradient(115deg, #06283d 30%, #0b5f5c)" data-testid="block-welcome">
        <div class="h-36 shrink-0 overflow-hidden md:h-auto md:w-[45%] md:[clip-path:polygon(0_0,100%_0,76%_100%,0_100%)]">
          @if (picture()) { <img class="h-full w-full object-cover md:max-h-72" [src]="picture()" [alt]="'Photo of the school' | t" data-testid="school-image" /> }
          @else if (!waiting()) { <app-school-drawing class="h-full" [name]="educore.school()?.name ?? ''" data-testid="school-drawing" /> }
        </div>
        <div class="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-6 md:pl-2">
          <h2 class="!text-xl !leading-tight sm:!text-2xl">@if (title()) { <span translate="no">{{ title() }}</span> } @else { <span class="block text-base font-semibold sm:text-lg">{{ 'Welcome to' | t }}</span><span translate="no">{{ educore.school()?.name }}</span> }</h2>
          @if (either(widget().text); as words) { <p class="m-0 mt-2 whitespace-pre-line text-sm text-slate-100" translate="no" data-testid="welcome-text">{{ words }}</p> }
          @else if (leads()) { <a class="mt-2 self-start text-sm font-semibold text-white underline" [routerLink]="[educore.base(), 'arrange']" data-testid="welcome-write">{{ 'Write your words of welcome' | t }}</a> }
          @if (motto()) { <span class="mt-3 h-1 w-14 rounded-full bg-amber-400" aria-hidden="true"></span><p class="m-0 mt-2 whitespace-pre-line text-sm font-semibold italic text-amber-300 sm:text-base" translate="no">{{ motto() }}</p> }
        </div>
      </section>
    } @else if (widget().type === 'numbers') {
      <section class="grid h-full grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3" [attr.aria-label]="title() || (info().label | t)" data-testid="block-numbers">
        @for (item of numbers(); track item.label) {
          <a class="card flex items-center gap-3 p-3 hover:border-brand" [routerLink]="item.link">
            <mat-icon class="!h-8 !w-8 shrink-0 !text-[32px]" [style.color]="item.color" aria-hidden="true">{{ item.icon }}</mat-icon>
            <span class="min-w-0"><strong class="block text-xl leading-tight text-navy">{{ item.value }}</strong><span class="block text-xs text-slate-600">{{ item.label | t }}</span></span>
          </a>
        }
      </section>
    } @else if (widget().type === 'portals') {
      <section class="grid h-full gap-3 sm:grid-cols-2" [attr.aria-label]="title() || (info().label | t)" data-testid="block-portals">
        @for (item of portals; track item.label) {
          <div class="@container relative flex h-full items-center gap-2 rounded-2xl p-3 text-white" [class.hover:brightness-110]="portalPage(item.key)" [style.background]="item.color" [attr.data-testid]="'portal-' + item.key">
            <mat-icon class="!h-8 !w-8 shrink-0 !text-[32px]" aria-hidden="true">{{ item.icon }}</mat-icon>
            <span class="min-w-0 flex-1">
              @if (portalPage(item.key); as page) {
                <a class="block text-sm font-bold text-white after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-amber-300" [routerLink]="page" [queryParams]="leads() ? { kind: item.kind } : null" [attr.data-testid]="'portal-open-' + item.key">{{ item.label | t }}</a>
              } @else { <strong class="block text-sm">{{ item.label | t }}</strong> }
              <span class="block text-xs @max-[13rem]:sr-only">{{ item.text | t }}</span>
              <span class="mt-1 flex flex-wrap items-center gap-x-2"><span class="pill shrink-0" [class]="educore.portals()[item.key] ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-700'">{{ (educore.portals()[item.key] ? 'Now open' : 'Switched off') | t }}</span>
              @if (portalLink(); as link) { <a class="relative z-10 py-1 text-xs font-semibold text-white underline" [routerLink]="link.path">{{ link.label | t }}</a> }</span></span>
            @if (portalPage(item.key)) { <mat-icon class="shrink-0 @max-[13rem]:!hidden" aria-hidden="true">chevron_right</mat-icon> }
          </div>
        }
      </section>
    } @else {
      <section class="card flex h-full flex-col p-4" [attr.data-testid]="'block-' + widget().type">
        <div class="mb-3 flex items-center gap-2">
          <mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ info().icon }}</mat-icon>
          <h2 class="min-w-0 flex-1 text-navy">{{ title() || (info().label | t) }}</h2>
          @if (more(); as link) { <a class="inline-flex min-h-9 shrink-0 items-center gap-0.5 text-sm font-semibold text-brand hover:underline" [routerLink]="link.path" [fragment]="link.fragment" data-testid="block-link">{{ link.label | t }}<mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">arrow_forward</mat-icon></a> }
        </div>
          @if (widget().type === 'results' && terms().length > 1 && !missing()) {
            <select class="mb-2 h-9 max-w-[12rem] self-start rounded-lg border border-slate-300 bg-white px-2 text-sm" [ngModel]="termId()" (ngModelChange)="showTerm($event)" [attr.aria-label]="'Term' | t" data-testid="block-term">
              @for (term of terms(); track term.id) { <option [value]="term.id">{{ educore.name(term) }}</option> }
            </select>
          }
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
          <button type="button" class="btn btn-small mt-2 self-start" (click)="load()">{{ 'Try again' | t }}</button>
        } @else if (loading()) {
          <div class="h-20 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
        } @else if (missing(); as hint) {
          <p class="m-0 text-sm text-slate-600" data-testid="block-missing">{{ hint.text | t }}
            @if (hint.link) { <a class="font-semibold text-brand hover:underline" [routerLink]="hint.link" [queryParams]="hint.query" data-testid="block-open">{{ 'Open' | t }}</a> }
          </p>
        } @else {
          @switch (widget().type) {
            @case ('today') {
              <p class="m-0 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold" [class]="now().state === 'open' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'" data-testid="today-state">
                <span class="h-3 w-3 shrink-0 rounded-full" [class]="now().state === 'open' ? 'bg-emerald-600' : 'bg-slate-400'" aria-hidden="true"></span><span>@if (now().off; as off) { {{ '{label}: {text}' | t: { label: (states_[now().state] | t), text: either(off) } }} } @else { {{ states_[now().state] | t }} }</span>
              </p>
              <dl class="m-0 my-3 grid gap-2 text-sm">
                <div class="flex justify-between gap-3"><dt class="shrink-0 font-semibold">{{ 'Today' | t }}</dt><dd class="m-0 text-right">{{ longDay(today) }}</dd></div>
                <div class="flex justify-between gap-3"><dt class="shrink-0 font-semibold">{{ 'Hours' | t }}</dt><dd class="m-0 text-right" data-testid="today-hours">@if (now().hours; as at) { {{ at.open }}–{{ at.close }} } @else if (now().state === 'closed' && calendar().week) { – } @else if (either(widget().text); as hours) { <span translate="no">{{ hours }}</span> } @else { <span class="text-slate-500">{{ 'Not given yet' | t }}</span> @if (writes()) { <a class="font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'life', 'calendar']" data-testid="hours-open">{{ 'Open' | t }}</a> } }</dd></div>
                @if (now().next) { <div class="flex justify-between gap-3"><dt class="font-semibold">{{ 'Next school day' | t }}</dt><dd class="m-0 text-right">{{ longDay(now().next) }}</dd></div> }
              </dl>
              @if (place(); as at) {
                <p class="m-0 mb-3 text-xs text-slate-600" data-testid="year-place">
                  @switch (at.state) {
                    @case ('term') { {{ '{term}, until {day}' | t: { term: educore.name(at.term), day: longDay(at.until) } }} }
                    @case ('break') { {{ 'No school term now. {term} begins on {day}.' | t: { term: educore.name(at.term), day: longDay(at.from) } }} }
                    @case ('over') { {{ 'The last term of this school year is over.' | t }} }
                  }
                </p>
              }
            }
            @case ('announcements') {
              <ul class="lines" data-testid="news-lines">
                @for (item of cut(news()); track item.id) {
                  <li><a class="flex items-center gap-2 py-2 text-sm hover:text-brand" [routerLink]="[educore.base(), 'life', 'announcements']" [fragment]="item.id"><mat-icon class="shrink-0" [class]="item.important ? 'text-red-700' : 'text-brand'" aria-hidden="true">{{ newsLooks[item.kind].icon }}</mat-icon>
                    <span class="min-w-0 flex-1"><span class="block font-semibold" translate="no">{{ either(item.title) }}</span><span class="block text-xs text-slate-600">{{ longDay(item.from) }}</span></span>
                    <span class="pill shrink-0" [class]="item.important ? 'bg-red-50 text-red-800' : 'bg-slate-100 text-slate-700'">{{ (item.important ? 'Important' : newsLooks[item.kind].label) | t }}</span></a></li>
                }
              </ul>
            }
            @case ('events') {
              <ul class="lines">
                @for (item of cut(dates()); track item.id) {
                  <li class="flex items-center gap-3 py-2 text-sm">
                    <span class="w-12 shrink-0 rounded-lg bg-brand-soft py-1 text-center font-bold leading-tight text-navy"><span class="block text-[11px] uppercase">{{ month(item.from) }}</span>{{ +item.from.slice(8) }}</span>
                    <span class="min-w-0"><strong class="block" translate="no">{{ either(item) }}</strong><span class="block text-xs text-slate-600">{{ longDay(item.from) }}{{ item.start ? ', ' + item.start : '' }}@if (item.place) { · <span translate="no">{{ item.place }}</span> }</span></span>
                  </li>
                }
              </ul>
            }
            @case ('clubs') {
              <ul class="m-0 grid list-none grid-cols-3 gap-2 p-0" data-testid="club-tiles">
                @for (item of clubs().slice(0, 6); track item.id) { <li class="flex flex-col items-center gap-1 rounded-xl border border-slate-200 px-1 py-2 text-center text-xs"><mat-icon class="text-brand" aria-hidden="true">{{ clubLooks[item.kind].icon }}</mat-icon><span class="w-full truncate font-semibold" translate="no">{{ either(item) }}</span><span class="text-slate-600">{{ 'Pupils: {count}' | t: { count: item.memberCount } }}</span></li> }
              </ul>
              @if (clubs().length > 6) { <p class="hint m-0 mt-2">{{ 'And {count} more.' | t: { count: clubs().length - 6 } }}</p> }
            }
            @case ('library') {
              <ul class="m-0 grid list-none grid-cols-3 gap-2 p-0" data-testid="shelf-tiles">
                @for (item of shelves(); track item.label) { <li class="flex flex-col items-center gap-1 rounded-xl border border-slate-200 px-1 py-2 text-center text-xs"><mat-icon class="text-brand" aria-hidden="true">{{ item.icon }}</mat-icon>{{ item.label | t }}<strong>{{ item.count }}</strong></li> }
              </ul>
            }
            @case ('myClasses') {
              <ul class="lines">
                @for (item of educore.classes(); track item.id) {
                  <li class="flex min-h-12 items-center gap-2 py-1">
                    <a class="min-w-0 flex-1 text-sm hover:text-brand" [routerLink]="[educore.base(), 'pupils']" [queryParams]="{ class: item.id }"><span class="block font-semibold" translate="no">{{ item.name }}</span><span class="block text-xs text-slate-500">{{ 'Pupils: {count}' | t: { count: item.pupilCount } }}</span></a>
                    <a class="btn btn-small shrink-0" [routerLink]="[educore.base(), 'marks']" [queryParams]="{ class: item.id }">{{ 'Enter marks' | t }}</a>
                  </li>
                }
              </ul>
            }
            @case ('progress') {
              <p class="m-0 mb-2 text-sm text-slate-600" data-testid="progress-count">{{ '{term}: {closed} of {count} classes closed' | t: { term: termName(), closed: closedCount(), count: educore.classes().length } }}</p>
              <ul class="lines">
                @for (row of cut(progress()); track row.id) {
                  <li><a class="flex min-h-10 items-center justify-between gap-3 py-1 text-sm hover:text-brand" [routerLink]="[educore.base(), 'marks', row.state.closed ? 'cards' : 'results']" [queryParams]="{ class: row.id, term: termId() }">
                    <span class="font-semibold" translate="no">{{ row.name }}</span><span class="text-right text-xs" [class]="row.done ? 'font-semibold text-emerald-700' : 'text-slate-600'">{{ row.text | t }}</span></a></li>
                }
              </ul>
            }
            @case ('results') {
              <dl class="m-0 grid grid-cols-2 gap-2 text-center sm:grid-cols-4" data-testid="results-figures">
                @for (item of figures(); track item.label) {
                  <div class="flex flex-col-reverse justify-end rounded-xl bg-slate-50 px-1 py-2"><dt class="text-xs text-slate-600">{{ item.label | t }}</dt><dd class="m-0 text-base font-bold text-navy">{{ item.value }}</dd></div>
                }
              </dl>
              <p class="hint m-0 my-2" data-testid="results-scope">{{ 'Closed classes only: {closed} of {count}, {pupils} pupils.' | t: { closed: school().closed, count: educore.classes().length, pupils: school().pupils } }}</p>
              <ul class="m-0 flex list-none items-end gap-2 overflow-x-auto rounded-xl bg-slate-50 p-3" [attr.aria-label]="'Average of each class' | t">
                @for (row of cut(classResults()); track row.id) {
                  <li class="min-w-12 flex-1"><a class="flex flex-col items-center gap-1 text-xs hover:text-brand" [routerLink]="[educore.base(), 'marks', 'results']" [queryParams]="{ class: row.id, term: termId() }">
                    <span class="font-bold text-navy">{{ row.average }}</span>
                    <span class="flex h-16 w-full items-end" aria-hidden="true"><span class="block w-full rounded-t-lg bg-brand" [style.height.%]="row.width"></span></span>
                    <span class="w-full truncate text-center font-semibold" translate="no">{{ row.name }}</span></a></li>
                }
              </ul>
            }
            @case ('moneyToday') {
              <p class="m-0 text-2xl font-bold text-navy" data-testid="money-today">{{ educore.money(money().total) }}</p>
              <ul class="lines mt-2 text-sm">
                @for (item of money().byMethod; track item.method) { <li class="flex justify-between gap-3 py-1.5"><span>{{ payLabels[item.method] | t }}</span><span class="font-semibold">{{ educore.money(item.amount) }}</span></li> }
                @empty { <li class="text-slate-600">{{ 'No payment yet today.' | t }}</li> }
              </ul>
            }
            @case ('feesYear') {
              @if (fees(); as sum) {
                <div class="flex items-center gap-3" data-testid="fees-year">
                  <dl class="m-0 grid min-w-0 flex-1 gap-2 text-xs">
                    <div><dt>{{ 'Paid' | t }}</dt><dd class="m-0 text-lg font-bold text-emerald-700">{{ educore.money(sum.paid) }}</dd></div>
                    <div><dt>{{ 'Left to pay' | t }}</dt><dd class="m-0 text-lg font-bold text-red-700">{{ educore.money(sum.left) }}</dd></div>
                    <div class="flex flex-wrap gap-x-2"><dt>{{ 'Of which late' | t }}</dt><dd class="m-0 font-bold">{{ educore.money(sum.late) }}</dd></div>
                  </dl>
                  <div class="relative h-24 w-24 shrink-0" role="img" [attr.aria-label]="'Paid: {share} of {due}' | t: { share: share(), due: educore.money(sum.due) }">
                    <svg viewBox="0 0 36 36" class="h-full w-full -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke-width="5" class="stroke-slate-200" /><circle cx="18" cy="18" r="15" fill="none" stroke-width="5" pathLength="100" class="stroke-emerald-600" [attr.stroke-dasharray]="rate() + ' 100'" /></svg>
                    <strong class="absolute inset-0 grid place-items-center text-base text-navy" data-testid="fees-rate">{{ share() }}</strong>
                  </div>
                </div>
                <p class="m-0 mt-3 text-xs font-semibold" aria-hidden="true">{{ educore.money(sum.paid) }} / {{ educore.money(sum.due) }}</p>
                <span class="mt-1 block h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><span class="block h-full rounded-full bg-emerald-600" [style.width.%]="rate()"></span></span>
                <p class="hint m-0 mt-2">{{ '{owing} of {count} pupils still owe. Worked out at {time}.' | t: { owing: sum.owing, count: sum.pupils, time: time(sum.at) } }}
                  @if (sum.withoutList) { {{ 'Pupils in a class without a fee list: {count}.' | t: { count: sum.withoutList } }} }</p>
              }
            }
            @case ('levels') {
              <ul class="m-0 grid list-none gap-1.5 p-0">
                @for (row of cut(levels()); track row.name) {
                  <li class="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-sm"><span class="truncate font-semibold" translate="no">{{ row.name }}</span>
                    <span class="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><span class="block h-full rounded-full bg-brand" [style.width.%]="row.width"></span></span>
                    <span class="text-right font-semibold">{{ row.count }}</span></li>
                }
              </ul>
            }
            @case ('rules') {
              <div class="flex items-center gap-3">
                <ul class="m-0 grid min-w-0 flex-1 list-none gap-2 p-0 text-sm" data-testid="rules-lines">
                  @for (line of cut(rules()); track $index) { <li class="flex gap-2"><mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-emerald-700" aria-hidden="true">check</mat-icon><span class="min-w-0 [overflow-wrap:anywhere]" translate="no">{{ line }}</span></li> }
                </ul>
                <span class="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true"><mat-icon class="!h-11 !w-11 !text-[44px]">handshake</mat-icon></span>
              </div>
            }
            @case ('note') { <p class="m-0 whitespace-pre-line text-sm" translate="no" data-testid="note-text">{{ either(widget().text) }}</p> }
          }
          @if (hidden()) { <button type="button" class="mt-2 self-start text-sm font-semibold text-brand hover:underline" (click)="all.set(true)">{{ 'Show all ({count})' | t: { count: hidden() } }}</button> }
        }
      </section>
    }
  `,
  styles: [`:host { display: block; height: 100%; }`, EDUCORE_STYLES],
})
export class HomeBlockComponent {
  protected readonly educore = inject(EducoreService);
  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  private readonly organization = inject(PartnerOrganizationContextService).organization;
  private readonly access = inject(PartnerAccessService);

  readonly widget = input.required<HomeWidget>();
  /** The roles the page is shown for: the person's own, or the one being tried out. */
  readonly roles = input.required<readonly Role[]>();
  readonly empty = output<boolean>();

  protected readonly payLabels = PAY_LABELS;
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly all = signal(false);
  protected readonly portals = PORTALS;
  protected readonly newsLooks = NEWS_LOOKS;
  protected readonly clubLooks = CLUB_LOOKS;
  protected readonly states_ = { open: 'School is open today', soon: 'The school opens later today', ended: 'The school day is over', closed: 'No school today' };
  protected readonly calendar = signal<SchoolCalendar>(EMPTY_CALENDAR);
  protected readonly news = signal<Announcement[]>([]);
  protected readonly clubs = signal<Club[]>([]);
  private readonly clubCount = signal<number | null>(null);
  private readonly shelfCounts = signal<number[]>([]);
  protected readonly shelves = computed(() => SHELVES.map((shelf, index) => ({ ...SHELF_LOOKS[shelf], count: this.shelfCounts()[index] ?? 0 })).filter((shelf) => shelf.count));
  protected readonly picture = signal('');
  /** The school has an image that is still on its way. */
  protected readonly waiting = signal(false);
  protected readonly termId = signal('');
  private readonly states = signal<Map<string, CardState>>(new Map());
  private readonly summary = signal<Record<string, ClassSummary>>({});
  protected readonly money = signal(dayTotals('', []));
  protected readonly fees = signal<FeesSummary | null>(null);
  protected readonly today = schoolDay();
  private turn = 0;

  protected readonly info = computed(() => WIDGET_INFO[this.widget().type]);
  protected readonly title = computed(() => this.either(this.widget().title));
  protected readonly motto = computed(() => this.either(this.educore.school()?.about.motto));
  protected readonly place = computed(() => placeInYear(this.educore.year(), this.today));
  protected readonly now = computed(() => todayAt(this.educore.year()?.terms ?? [], this.calendar(), this.today, clockInCameroon()));
  protected readonly dates = computed(() => datesFrom(this.educore.year(), this.calendar(), this.today));
  /** Written and published on the page About our school; the server copies them to the school. */
  protected readonly rules = computed(() => this.either(this.educore.school()?.about.rules).split('\n').filter(Boolean));
  protected readonly rate = computed(() => {
    const sum = this.fees();
    return sum?.due ? Math.max(0, Math.min(100, Math.floor((sum.paid / sum.due) * 100))) : 0;
  });
  protected readonly share = computed(() => `${this.rate()}\u00a0%`);
  protected readonly terms = computed(() => this.educore.year()?.terms ?? []);
  protected readonly termName = computed(() => this.educore.name(this.terms().find((term) => term.id === this.termId())));
  private readonly image = computed(() => `${this.educore.school()?.id}/${this.educore.school()?.image}/${this.educore.school()?.about.photo}`);
  private readonly office = computed(() => this.roles().some((role) => role !== 'teacher'));
  /** Who writes the calendar, announcements, clubs and library. */
  protected readonly writes = computed(() => this.roles().some((role) => (MAY.news as readonly Role[]).includes(role)));
  protected readonly portalLink = computed(() => {
    const base = this.educore.base();
    return this.leads() ? { label: 'Settings', path: [base, 'settings', 'portals'] } : this.writes() ? { label: 'Links to confirm', path: [base, 'families'] } : null;
  });
  /** Where the whole card of an open portal leads: the owner and the head see what a family sees, the office the links to confirm. */
  protected portalPage(key: (typeof PORTALS)[number]['key']): string[] | null {
    if (!this.educore.portals()[key]) return null;
    return this.leads() ? [this.educore.base(), 'portal'] : this.writes() ? [this.educore.base(), 'families'] : null;
  }
  protected readonly leads = computed(() => this.roles().some((role) => (MAY.settings as readonly Role[]).includes(role)));

  protected readonly numbers = computed(() => {
    const school = this.educore.school();
    const base = this.educore.base();
    const [pupils, classes] = [[base, 'pupils'], [base, 'classes']];
    // A teacher's list holds only their own classes.
    const office = this.office() && this.educore.office();
    return [
      { label: 'Pupils', value: school?.pupilCount ?? 0, icon: 'groups', color: '#6d4bd8', link: pupils },
      ...(school && school.teacherCount !== null ? [{ label: 'Teachers', value: school.teacherCount, icon: 'school', color: '#1467c8', link: this.leads() ? [base, 'settings'] : classes }] : []),
      ...(office ? [
        { label: 'Classes', value: this.educore.classes().length, icon: 'meeting_room', color: '#0f7a4f', link: classes },
        { label: 'Levels', value: levelsOf(this.educore.classes()).length, icon: 'account_tree', color: '#c47a00', link: classes },
      ] : []),
      ...(this.clubCount() === null ? [] : [{ label: 'Clubs', value: this.clubCount() ?? 0, icon: 'diversity_3', color: '#b0366b', link: [base, 'life', 'clubs'] }]),
    ];
  });
  protected readonly progress = computed(() => this.educore.classes().map((item) => {
    const state = this.states().get(item.id) ?? { closed: false, pending: true, version: 0, shown: 0, on: '', byName: '' };
    const text = !state.closed ? 'Term still open' : !state.version ? 'Closed, no report cards yet' : state.pending ? 'Report cards to publish again' : 'Report cards published';
    return { id: item.id, name: item.name, state, text, done: state.closed && !state.pending };
  }));
  protected readonly closedCount = computed(() => this.progress().filter((row) => row.state.closed).length);

  protected readonly school = computed(() => schoolResults(Object.values(this.summary())));
  protected readonly figures = computed(() => {
    const { average, passRate, highest, lowest } = this.school();
    const show = (value: number | null) => (value === null ? '–' : this.educore.average(value));
    return [
      { label: 'Average', value: show(average) }, { label: 'Pass rate', value: passRate === null ? '–' : `${passRate}\u00a0%` },
      { label: 'Highest average', value: show(highest) }, { label: 'Lowest average', value: show(lowest) },
    ];
  });
  protected readonly classResults = computed(() => this.educore.classes().flatMap((item) => {
    const found = this.summary()[item.id];
    return found?.average === undefined || found.average === null ? [] : [{ id: item.id, name: item.name, average: this.educore.average(found.average), width: (found.average / (this.educore.school()?.scale.max || 20)) * 100 }];
  }));
  protected readonly levels = computed(() => {
    const levels = levelsOf(this.educore.classes());
    const most = Math.max(1, ...levels.map((level) => level.pupilCount));
    return levels.map((level) => ({ name: level.name, count: level.pupilCount, width: (level.pupilCount / most) * 100 }));
  });
  protected readonly aboutLink = computed(() => ['/partner/org', this.educore.organizationId(), 'about']);

  /** Where to read more about what the block shows. */
  protected readonly more = computed((): (Way & { label: string }) | null => {
    const base = this.educore.base();
    switch (this.widget().type) {
      case 'myClasses': return { label: 'View pupils', path: [base, 'pupils'] };
      case 'feesYear': return { label: 'View fees', path: [base, 'fees'] };
      case 'moneyToday': return { label: 'View payments', path: [base, 'fees', 'day'] };
      case 'results': return { label: 'View results', path: [base, 'marks', 'results'] };
      case 'progress': return { label: 'View report cards', path: [base, 'marks', 'cards'] };
      case 'levels': return { label: 'View classes', path: [base, 'classes'] };
      case 'today':
      case 'events': return { label: 'View calendar', path: [base, 'life', 'calendar'] };
      case 'announcements': return { label: 'View all', path: [base, 'life', 'announcements'] };
      case 'clubs': return { label: 'View clubs', path: [base, 'life', 'clubs'] };
      case 'library': return { label: 'View library', path: [base, 'life', 'library'] };
      case 'rules': return this.rules().length && this.organization()?.aboutPage === 'on' ? { label: 'View all rules', path: this.aboutLink(), fragment: `about-${this.educore.school()?.about.rulesSection}` } : null;
      default: return null;
    }
  });
  /** How many lines there are when some are left out. */
  protected readonly hidden = computed(() => {
    const lists: Partial<Record<WidgetType, () => unknown[]>> = { progress: this.progress, results: this.classResults, levels: this.levels, announcements: this.news, events: this.dates, rules: this.rules };
    const lines = lists[this.widget().type]?.().length ?? 0;
    return !this.all() && this.widget().lines && lines > this.widget().lines ? lines : 0;
  });

  /** What to do first, for those who can; null when there is something to show. */
  private readonly lack = computed((): { text: string; link?: string[]; query?: Record<string, string> } | null => {
    const base = this.educore.base();
    const noClass = this.educore.classes().length ? null : { text: 'Add a class first.', link: [base, 'classes'] };
    switch (this.widget().type) {
      case 'myClasses':
        if (this.educore.classes().length && !this.educore.office()) return null;
        return { text: this.educore.office() ? 'Each teacher sees their own classes here.' : 'No class has been given to you in this school year. Ask the head to add your classes, under Settings, People.' };
      case 'progress':
      case 'levels':
        return noClass;
      case 'results':
        return noClass ?? (Object.keys(this.summary()).length || this.asked() ? null : { text: 'No class has closed a term yet.', link: [base, 'marks', 'results'] });
      case 'feesYear':
        return this.fees()?.pupils ? null : { text: 'No class with pupils has a fee list yet.', link: [base, 'fees', 'lists'] };
      case 'events':
        return this.dates().length ? null : { text: 'The last term of this school year is over.' };
      case 'announcements':
        return this.news().length ? null : { text: 'No announcement now.', link: this.writes() ? [base, 'life', 'announcements'] : undefined };
      case 'clubs':
        return this.clubs().length ? null : { text: 'No club yet.', link: this.writes() ? [base, 'life', 'clubs'] : undefined };
      case 'rules':
        if (this.rules().length) return null;
        // The page belongs to the organization: its owner, administrators and the editors they name write it.
        return this.access.can('organization.configure')
          ? { text: 'No school rules published yet.', link: [...this.aboutLink(), 'edit'], query: { section: 'schoolrules' } }
          : { text: 'No school rules published yet. The owner or an administrator of the organization writes them on the page About our school.' };
      case 'library':
        return this.shelves().length ? null : { text: 'The library is still empty.', link: this.writes() ? [base, 'life', 'library'] : undefined };
      default:
        return null;
    }
  });
  /** A term was chosen by hand: an empty one stays on the screen. */
  private readonly asked = signal(false);
  protected readonly missing = computed(() => (this.loading() ? null : this.lack()));

  constructor() {
    effect(() => {
      this.widget().type;
      untracked(() => void this.load());
    });
    effect(() => {
      // A new image shows at once, also on the page Arrange.
      if (this.widget().type !== 'welcome') return;
      this.image();
      untracked(() => void this.loadPicture());
    });
    effect(() => {
      const gone = !!this.missing() && !this.error() && !this.leads() && !this.writes() && this.widget().type !== 'myClasses';
      untracked(() => this.empty.emit(gone));
    });
  }

  protected cut<T>(rows: T[]): T[] {
    return this.all() || !this.widget().lines ? rows : rows.slice(0, this.widget().lines);
  }
  /** The person's language, else the other one. */
  protected either(text: { en: string; fr: string } | undefined): string {
    return text ? this.educore.name(text) || text.en || text.fr : '';
  }
  protected longDay(day: string): string {
    return new Date(`${day}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  protected month(day: string): string {
    return new Date(`${day}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short' });
  }
  protected time(at: Date): string {
    return at.toLocaleTimeString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' });
  }

  protected async showTerm(id: string): Promise<void> {
    this.asked.set(true);
    await this.run(async (current) => {
      const found = await this.educore.resultsSummary(id);
      if (!current()) return;
      this.termId.set(id);
      this.summary.set(found);
    });
  }

  protected async load(): Promise<void> {
    const type = this.widget().type;
    if (!['today', 'events', 'announcements', 'clubs', 'library', 'numbers', 'progress', 'results', 'moneyToday', 'feesYear'].includes(type)) return;
    await this.run(async (current) => {
      const term = currentTerm(this.terms(), this.today);
      const keep = <T>(target: { set: (value: T) => void }, value: T) => {
        if (current()) target.set(value);
      };
      if (type === 'today' || type === 'events') keep(this.calendar, await this.educore.calendar());
      if (type === 'announcements') {
        const shown = (await this.educore.announcements()).filter((item) => item.from <= this.today && this.today <= item.until);
        keep(this.news, [...shown.filter((item) => item.important), ...shown.filter((item) => !item.important)]);
      }
      if (type === 'clubs') keep(this.clubs, (await this.educore.clubs()).filter((club) => club.active));
      if (type === 'numbers') keep(this.clubCount, await this.educore.clubCount());
      if (type === 'library') keep(this.shelfCounts, await this.educore.libraryCounts(SHELVES));
      if (type === 'progress' && term) {
        const states = await this.educore.cardStates(term.id);
        if (!current()) return;
        this.termId.set(term.id);
        this.states.set(states);
      }
      if (type === 'results' && term) {
        // This term, or the last one in which a class was closed.
        const past = this.terms().slice(0, this.terms().indexOf(term) + 1).reverse();
        for (const item of past) {
          const found = await this.educore.resultsSummary(item.id);
          if (!current()) return;
          this.termId.set(item.id);
          this.summary.set(found);
          if (Object.keys(found).length) break;
        }
      }
      if (type === 'moneyToday') {
        const payments = await this.educore.paymentsOn(this.today);
        if (current()) this.money.set(dayTotals(this.today, payments));
      }
      if (type === 'feesYear') {
        let sum = await this.educore.feesSummary();
        if (!sum || Date.now() - sum.at.getTime() > HOUR) {
          await this.educore.call('sumFees');
          sum = await this.educore.feesSummary();
        }
        if (current()) this.fees.set(sum);
      }
    });
  }

  private async run(work: (current: () => boolean) => Promise<void>): Promise<void> {
    const turn = ++this.turn;
    this.error.set('');
    this.loading.set(true);
    try {
      await work(() => turn === this.turn);
    } catch (error) {
      if (turn === this.turn) this.error.set(this.educore.explain(error));
    } finally {
      if (turn === this.turn) this.loading.set(false);
    }
  }

  /** The school's own image; else, on wide screens, the first photo of the page About our school; else the drawing. */
  private async loadPicture(): Promise<void> {
    const wanted = this.image();
    const school = this.educore.school();
    const photo = matchMedia('(min-width: 768px)').matches ? school?.about.photo : '';
    this.waiting.set(!!(school?.image || photo));
    let picture = '';
    try {
      picture = school?.image ? await this.educore.schoolImage() : photo ? await this.about.photo(this.educore.organizationId(), photo) : '';
    } catch {
      // The drawing takes its place.
    }
    if (wanted !== this.image()) return;
    this.picture.set(picture);
    this.waiting.set(false);
  }
}
