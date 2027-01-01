import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CardState, ClosedResults, LIMITS, currentTerm, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { MarksNavComponent } from './marks-nav.component';

/** The report cards of a class in a term: the head's comments, then preview, publish and print. */
@Component({
  selector: 'app-educore-cards',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe, MarksNavComponent],
  template: `
    @if (!educore.may('results')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-marks-nav />
      <div class="grid grid-cols-2 gap-2 sm:max-w-lg sm:gap-3">
        <label class="field">{{ 'Class' | t }}
          <select #classes (change)="choose('class', classes, classId())" data-testid="cards-class">@for (item of educore.classes(); track item.id) { <option [value]="item.id" [selected]="item.id === classId()">{{ item.name }}</option> }</select>
        </label>
        <label class="field">{{ 'Term' | t }}
          <select #terms (change)="choose('term', terms, termId())" data-testid="cards-term">@for (item of educore.year()?.terms ?? []; track item.id) { <option [value]="item.id" [selected]="item.id === termId()">{{ educore.name(item) }}</option> }</select>
        </label>
      </div>
      @if (error()) { <p class="error !mt-3" role="alert" data-testid="cards-error">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!educore.classes().length) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No class yet.' | t }}</p>
      } @else if (state(); as now) {
        <section class="card mt-3 grid gap-2 p-3 sm:max-w-2xl sm:p-4">
          @if (now.version) {
            <p class="m-0 text-sm font-semibold text-emerald-800" data-testid="cards-version">{{ 'Version {version} was published on {date} by {name}.' | t: { version: now.version, date: educore.day(now.on), name: now.byName } }}</p>
            @if (now.pending) { <p class="m-0 text-sm text-amber-900" data-testid="cards-pending">{{ 'Something changed since. The published report cards stay as they are; publish again to make a new version.' | t }}</p> }
          }
          @if (!now.closed) {
            <p class="m-0 text-sm" data-testid="cards-open">{{ 'Report cards are made once the term is closed for the class.' | t }}</p>
          } @else if (now.pending) {
            <p class="hint m-0">{{ 'Write your comments, look at the preview, then publish. A published report card never changes: a correction makes a new version.' | t }}</p>
          }
          <div class="flex flex-wrap gap-2">
            @if (!now.closed) { <a class="btn btn-main" [routerLink]="[educore.base(), 'marks', 'results']" queryParamsHandling="merge">{{ 'Averages and ranks' | t }}</a> }
            @else if (now.pending) {
              <a class="btn" [routerLink]="[educore.base(), 'marks', 'cards', 'print']" [queryParams]="{ class: classId(), term: termId(), preview: 1 }" data-testid="cards-preview">{{ 'Preview' | t }}</a>
              <button type="button" class="btn btn-main" (click)="publish()" [disabled]="busy() || changes().length > 0" data-testid="cards-publish">{{ 'Publish' | t }}</button>
            }
            @if (now.version) { <a class="btn" [routerLink]="[educore.base(), 'marks', 'cards', 'print']" [queryParams]="{ class: classId(), term: termId() }" data-testid="cards-print-class"><mat-icon>print</mat-icon>{{ 'Print the class' | t }}</a> }
          </div>
          @if (now.version) {
            <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2" data-testid="cards-families">
              <p class="m-0 min-w-0 flex-1 text-sm">{{ (!now.shown ? 'Parents and pupils do not see these report cards.' : now.shown === now.version ? 'Parents and pupils see these report cards in their portal.' : 'Parents and pupils still see version {version}.') | t: { version: now.shown } }}</p>
              @if (now.shown !== now.version) { <button type="button" class="btn btn-line" (click)="show(true)" [disabled]="busy()" data-testid="cards-show">{{ 'Show to parents' | t }}</button> }
              @if (now.shown) { <button type="button" class="btn" (click)="show(false)" [disabled]="busy()" data-testid="cards-hide">{{ 'Hide from parents' | t }}</button> }
            </div>
          }
          @if (failed()) { <p class="error" role="alert" data-testid="cards-failed">{{ failed() }}</p> }
        </section>
        @if (results(); as found) {
          <ul class="card lines !mt-3 overflow-hidden" data-testid="cards-list">
            @for (pupil of found.pupils; track pupil.id) {
              <li class="grid gap-1.5 px-3 py-2 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:items-center sm:gap-4 sm:px-4">
                <div class="flex items-baseline gap-2 text-sm">
                  <span class="w-6 shrink-0 text-center font-bold text-navy">{{ pupil.rank || '–' }}</span>
                  <span class="min-w-0 flex-1 font-semibold text-navy" translate="no">{{ pupil.name }}</span>
                  <strong [class]="pupil.average !== null && pupil.average < (found.scale.pass ?? 0) ? 'text-red-700' : 'text-navy'">{{ pupil.average === null ? '–' : educore.average(pupil.average) }}</strong>
                </div>
                <input class="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-navy" autocomplete="off" [maxLength]="length" [value]="comments()[pupil.id] ?? ''"
                  [placeholder]="'Comment of the head' | t" [attr.aria-label]="('Comment of the head' | t) + ', ' + pupil.name" (input)="type(pupil.id, $event)" data-testid="comment" />
              </li>
            }
          </ul>
          <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white py-2 pl-3 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none">
            <button type="button" class="btn btn-main" (click)="save()" [disabled]="busy() || !changes().length" data-testid="comments-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <p class="m-0 min-w-0 flex-1 text-sm" role="status" data-testid="comments-status">
              @if (changes().length) { {{ 'Comments not saved yet: {count}' | t: { count: changes().length } }} }
              @else if (saved()) { <span class="font-semibold text-emerald-700">{{ 'Saved.' | t }}</span> }
            </p>
          </div>
        }
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class CardsComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly length = LIMITS.comment;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  /** Why saving or publishing did not work: shown beside the buttons. */
  protected readonly failed = signal('');
  protected readonly state = signal<CardState | null>(null);
  protected readonly results = signal<ClosedResults | null>(null);
  private readonly stored = signal<Record<string, string>>({});
  protected readonly comments = signal<Record<string, string>>({});

  protected readonly classId = computed(() => (this.educore.classes().find((item) => item.id === this.query()?.get('class')) ?? this.educore.classes()[0])?.id ?? '');
  protected readonly termId = computed(() => currentTerm(this.educore.year()?.terms ?? [], schoolDay(), this.query()?.get('term'))?.id ?? '');
  protected readonly changes = computed(() => Object.entries(this.comments()).map(([id, typed]) => [id, typed.trim()] as const).filter(([id, typed]) => typed !== (this.stored()[id] ?? '')));

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const place = [this.classId(), this.termId()] as const;
      untracked(() => void this.load(...place));
    });
  }

  private async load(classId: string, termId: string): Promise<void> {
    this.error.set('');
    this.failed.set('');
    this.saved.set(false);
    this.state.set(null);
    this.results.set(null);
    this.stored.set({});
    this.comments.set({});
    if (!classId || !termId || !this.educore.may('results')) return this.loading.set(false);
    this.loading.set(true);
    const current = () => classId === this.classId() && termId === this.termId();
    try {
      const state = await this.educore.cardState(classId, termId);
      const [results, comments] = state.closed ? await Promise.all([this.educore.closedResults(classId, termId), this.educore.comments(classId, termId)]) : [null, {}];
      if (!current()) return;
      this.stored.set(comments);
      this.comments.set({ ...comments });
      this.results.set(results);
      this.state.set(state);
    } catch (error) {
      if (current()) this.error.set(this.educore.explain(error));
    } finally {
      if (current()) this.loading.set(false);
    }
  }

  protected type(pupilId: string, event: Event): void {
    this.saved.set(false);
    this.comments.update((comments) => ({ ...comments, [pupilId]: (event.target as HTMLInputElement).value }));
  }
  protected choose(what: 'class' | 'term', list: HTMLSelectElement, before: string): void {
    if (!this.canLeave()) {
      list.value = before;
      return;
    }
    void this.router.navigate([], { queryParams: { [what]: list.value }, queryParamsHandling: 'merge', replaceUrl: true });
  }
  /** Used by the route's canDeactivate, and before another class is shown. */
  canLeave(): boolean {
    return !this.changes().length || confirm(this.i18n.t('Some comments are not saved. Leave without saving them?'));
  }
  @HostListener('window:beforeunload', ['$event'])
  protected warn(event: BeforeUnloadEvent): void {
    if (this.changes().length) event.preventDefault();
  }

  private async run(op: string, data: Record<string, unknown>, after: (place: readonly [string, string]) => Promise<void> | void): Promise<void> {
    if (this.busy()) return;
    const place = [this.classId(), this.termId()] as const;
    this.busy.set(true);
    this.failed.set('');
    try {
      await this.educore.call(op, { classId: place[0], termId: place[1], ...data });
      if (place[0] === this.classId() && place[1] === this.termId()) await after(place);
    } catch (error) {
      this.failed.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
  protected save(): Promise<void> {
    const changes = Object.fromEntries(this.changes());
    return this.run('saveComments', { comments: changes }, () => {
      this.stored.update((stored) => ({ ...stored, ...changes }));
      this.state.update((state) => (state ? { ...state, pending: true } : state));
      this.saved.set(true);
    });
  }
  protected show(show: boolean): Promise<void> {
    return this.run('showCards', { show }, async ([classId, termId]) => this.state.set(await this.educore.cardState(classId, termId)));
  }
  protected publish(): Promise<void> {
    return this.run('publishCards', {}, async ([classId, termId]) => this.state.set(await this.educore.cardState(classId, termId)));
  }
}
