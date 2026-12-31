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
import { ClassSummary, FeesSummary, HomeWidget, LINK_INFO, WIDGET_INFO, WidgetType, placeInYear, schoolResults } from './home-model';

const HOUR = 3_600_000;

/**
 * One block of the school home. It reads its own data when it comes into view,
 * with the rights of the person. Without data the office sees what is missing;
 * for everybody else the block goes away (`empty`).
 */
@Component({
  selector: 'app-home-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (widget().type === 'welcome') {
      <section class="flex overflow-hidden rounded-2xl bg-always-navy text-white" [attr.data-testid]="'block-welcome'">
        <div class="min-w-0 flex-1 p-4 sm:p-6">
          <h2 class="!text-lg sm:!text-2xl" translate="no">{{ title() || educore.school()?.name }}</h2>
          @if (motto()) { <p class="m-0 mt-1 whitespace-pre-line text-sm font-semibold text-amber-300 sm:text-base" translate="no">{{ motto() }}</p> }
          @if (place(); as at) {
            <p class="m-0 mt-2 text-sm text-slate-200" data-testid="year-place">
              @switch (at.state) {
                @case ('term') { {{ '{term}, until {day}' | t: { term: educore.name(at.term), day: longDay(at.until) } }} }
                @case ('break') { {{ 'No school term now. {term} begins on {day}.' | t: { term: educore.name(at.term), day: longDay(at.from) } }} }
                @case ('over') { {{ 'The last term of this school year is over.' | t }} }
              }
            </p>
          }
        </div>
        @if (photo()) { <img class="hidden max-h-44 w-2/5 object-cover md:block" [src]="photo()" [alt]="'Photo of the school' | t" /> }
      </section>
    } @else {
      <section class="card flex h-full flex-col p-4" [attr.data-testid]="'block-' + widget().type">
        <div class="mb-3 flex items-center gap-2">
          <mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ info().icon }}</mat-icon>
          <h2 class="min-w-0 flex-1 text-navy">{{ title() || (info().label | t) }}</h2>
          @if (widget().type === 'results' && terms().length > 1 && !missing()) {
            <select class="h-9 max-w-[9rem] rounded-lg border border-slate-300 bg-white px-2 text-sm" [ngModel]="termId()" (ngModelChange)="showTerm($event)" [attr.aria-label]="'Term' | t" data-testid="block-term">
              @for (term of terms(); track term.id) { <option [value]="term.id">{{ educore.name(term) }}</option> }
            </select>
          }
        </div>
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
          <button type="button" class="btn btn-small mt-2 self-start" (click)="load()">{{ 'Try again' | t }}</button>
        } @else if (loading()) {
          <div class="h-20 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
        } @else if (missing(); as hint) {
          <p class="m-0 text-sm text-slate-600" data-testid="block-missing">{{ hint.text | t }}
            @if (hint.link) { <a class="font-semibold text-brand hover:underline" [routerLink]="hint.link">{{ 'Open' | t }}</a> }
          </p>
        } @else {
          @switch (widget().type) {
            @case ('numbers') {
              <dl class="m-0 grid grid-cols-3 gap-2 text-center">
                @for (item of numbers(); track item.label) {
                  <div class="flex flex-col-reverse justify-end rounded-xl bg-slate-50 px-1 py-3"><dt class="text-xs text-slate-600">{{ item.label | t }}</dt><dd class="m-0 text-xl font-bold text-navy">{{ item.value }}</dd></div>
                }
              </dl>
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
              <ul class="m-0 grid list-none gap-1.5 p-0">
                @for (row of cut(classResults()); track row.id) {
                  <li><a class="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-sm hover:text-brand" [routerLink]="[educore.base(), 'marks', 'results']" [queryParams]="{ class: row.id, term: termId() }">
                    <span class="truncate font-semibold" translate="no">{{ row.name }}</span>
                    <span class="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><span class="block h-full rounded-full bg-brand" [style.width.%]="row.width"></span></span>
                    <span class="text-right font-semibold">{{ row.average }}</span></a></li>
                }
              </ul>
            }
            @case ('moneyToday') {
              <p class="m-0 text-2xl font-bold text-navy" data-testid="money-today">{{ educore.money(money().total) }}</p>
              <ul class="lines mt-2 text-sm">
                @for (item of money().byMethod; track item.method) { <li class="flex justify-between gap-3 py-1.5"><span>{{ payLabels[item.method] | t }}</span><span class="font-semibold">{{ educore.money(item.amount) }}</span></li> }
                @empty { <li class="text-slate-600">{{ 'No payment yet today.' | t }}</li> }
              </ul>
              <a class="mt-auto pt-3 text-sm font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'fees', 'day']">{{ 'Payments of a day' | t }}</a>
            }
            @case ('feesYear') {
              @if (fees(); as sum) {
                <dl class="m-0 grid gap-1 text-sm" data-testid="fees-year">
                  <div class="flex justify-between gap-3"><dt>{{ 'To receive' | t }}</dt><dd class="m-0 font-bold text-navy">{{ educore.money(sum.due) }}</dd></div>
                  <div class="flex justify-between gap-3"><dt>{{ 'Paid' | t }}</dt><dd class="m-0 font-bold text-emerald-700">{{ educore.money(sum.paid) }}</dd></div>
                  <div class="flex justify-between gap-3"><dt>{{ 'Left to pay' | t }}</dt><dd class="m-0 font-bold text-navy">{{ educore.money(sum.left) }}</dd></div>
                  <div class="flex justify-between gap-3"><dt>{{ 'Of which late' | t }}</dt><dd class="m-0 font-bold text-red-700">{{ educore.money(sum.late) }}</dd></div>
                </dl>
                <p class="hint m-0 mt-2">{{ '{owing} of {count} pupils still owe. Worked out at {time}.' | t: { owing: sum.owing, count: sum.pupils, time: time(sum.at) } }}
                  @if (sum.withoutList) { {{ 'Pupils in a class without a fee list: {count}.' | t: { count: sum.withoutList } }} }</p>
                <a class="mt-auto pt-3 text-sm font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'fees']">{{ 'Who owes' | t }}</a>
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
              <a class="btn self-start" [routerLink]="aboutLink()"><mat-icon aria-hidden="true">info</mat-icon>{{ access.aboutPageName() | t }}</a>
            }
            @case ('note') { <p class="m-0 whitespace-pre-line text-sm" translate="no" data-testid="note-text">{{ either(widget().text) }}</p> }
            @case ('links') {
              <div class="flex flex-wrap gap-2">
                @for (link of links(); track link.label) { <a class="btn" [routerLink]="[educore.base()].concat(link.path)"><mat-icon aria-hidden="true">{{ link.icon }}</mat-icon>{{ link.label | t }}</a> }
              </div>
            }
          }
          @if (more()) { <button type="button" class="mt-2 self-start text-sm font-semibold text-brand hover:underline" (click)="all.set(true)">{{ 'Show all ({count})' | t: { count: more() } }}</button> }
        }
      </section>
    }
  `,
  styles: [`:host { display: block; height: 100%; }`, EDUCORE_STYLES],
})
export class HomeBlockComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly access = inject(PartnerAccessService);
  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  private readonly organization = inject(PartnerOrganizationContextService).organization;

  readonly widget = input.required<HomeWidget>();
  /** The roles the page is shown for: the person's own, or the one being tried out. */
  readonly roles = input.required<readonly Role[]>();
  readonly empty = output<boolean>();

  protected readonly payLabels = PAY_LABELS;
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly all = signal(false);
  protected readonly photo = signal('');
  protected readonly termId = signal('');
  private readonly states = signal<Map<string, CardState>>(new Map());
  private readonly summary = signal<Record<string, ClassSummary>>({});
  protected readonly money = signal(dayTotals('', []));
  protected readonly fees = signal<FeesSummary | null>(null);
  private readonly today = schoolDay();
  private turn = 0;

  protected readonly info = computed(() => WIDGET_INFO[this.widget().type]);
  protected readonly title = computed(() => this.either(this.widget().title));
  protected readonly motto = computed(() => this.either(this.educore.school()?.about.motto));
  protected readonly place = computed(() => placeInYear(this.educore.year(), this.today));
  protected readonly terms = computed(() => this.educore.year()?.terms ?? []);
  protected readonly termName = computed(() => this.educore.name(this.terms().find((term) => term.id === this.termId())));
  private readonly office = computed(() => this.roles().some((role) => role !== 'teacher'));
  private readonly leads = computed(() => this.roles().some((role) => (MAY.settings as readonly Role[]).includes(role)));

  protected readonly numbers = computed(() => {
    const school = this.educore.school();
    return [
      { label: 'Pupils', value: school?.pupilCount ?? 0 },
      // A teacher's list holds only their own classes.
      ...(this.office() && this.educore.office() ? [{ label: 'Classes', value: this.educore.classes().length }] : []),
      ...(school?.teacherCount === null || !school ? [] : [{ label: 'Teachers', value: school.teacherCount }]),
    ];
  });
  protected readonly progress = computed(() => this.educore.classes().map((item) => {
    const state = this.states().get(item.id) ?? { closed: false, pending: true, version: 0, on: '', byName: '' };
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
  protected readonly links = computed(() => this.widget().pages.map((page) => LINK_INFO[page]).filter((link) => !link?.right || this.roles().some((role) => (MAY[link.right!] as readonly Role[]).includes(role))));
  protected readonly aboutLink = computed(() => ['/partner/org', this.educore.organizationId(), 'about']);

  /** How many lines there are when some are left out. */
  protected readonly more = computed(() => {
    const lists: Partial<Record<WidgetType, () => unknown[]>> = { progress: this.progress, results: this.classResults, levels: this.levels };
    const lines = lists[this.widget().type]?.().length ?? 0;
    return !this.all() && this.widget().lines && lines > this.widget().lines ? lines : 0;
  });

  /** What to do first, for those who can; null when there is something to show. */
  private readonly lack = computed((): { text: string; link?: string[] } | null => {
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
      case 'rules':
        return this.organization()?.aboutPage === 'on' ? null : { text: 'The page about the school is not switched on yet.', link: this.aboutLink() };
      case 'links':
        return this.links().length ? null : { text: 'None of these shortcuts is for this role.' };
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
      const gone = !!this.missing() && !this.error() && !this.leads() && this.widget().type !== 'myClasses';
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
    if (type === 'welcome') return this.loadPhoto();
    if (!['progress', 'results', 'moneyToday', 'feesYear'].includes(type)) return;
    await this.run(async (current) => {
      const term = currentTerm(this.terms(), this.today);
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

  /** Only where it is shown: a phone does not pay for it. The page is complete without it. */
  private async loadPhoto(): Promise<void> {
    const file = this.educore.school()?.about.photo;
    if (!file || !matchMedia('(min-width: 768px)').matches) return;
    try {
      this.photo.set(await this.about.photo(this.educore.organizationId(), file));
    } catch {
      this.photo.set('');
    }
  }
}
