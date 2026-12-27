import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Band, ClosedResults, bandOf, currentTerm, fullName, schoolDay } from '../educore-model';
import { TermResults, termResults } from '../educore-results';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { MarksNavComponent } from './marks-nav.component';

/** A class in a term: averages, ranks and the marks still missing; closing the term, and opening it again. */
@Component({
  selector: 'app-educore-results',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, MarksNavComponent],
  template: `
    @if (!educore.may('results')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-marks-nav />
      <div class="grid grid-cols-2 gap-2 sm:max-w-lg sm:gap-3">
        <label class="field">{{ 'Class' | t }}
          <select [ngModel]="classId()" (ngModelChange)="choose({ class: $event })" data-testid="results-class">@for (item of educore.classes(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }</select>
        </label>
        <label class="field">{{ 'Term' | t }}
          <select [ngModel]="termId()" (ngModelChange)="choose({ term: $event })" data-testid="results-term">@for (item of educore.year()?.terms ?? []; track item.id) { <option [value]="item.id">{{ educore.name(item) }}</option> }</select>
        </label>
      </div>
      @if (error()) { <p class="error !mt-3" role="alert" data-testid="results-error">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!educore.classes().length) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No class yet.' | t }}</p>
      } @else if (results(); as found) {
        @if (closed(); as done) {
          <p class="m-0 mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" data-testid="results-closed">{{ 'Closed on {date} by {name}. These results are final.' | t: { date: educore.day(done.closedOn), name: done.closedByName } }}</p>
        }
        <dl class="card m-0 mt-3 grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 sm:max-w-2xl sm:grid-cols-4 sm:text-center" data-testid="results-totals">
          <div><dt class="text-xs text-slate-600">{{ 'Class average' | t }}</dt><dd class="m-0 text-sm font-bold text-navy">{{ show(found.average) }}</dd></div>
          <div><dt class="text-xs text-slate-600">{{ 'Highest average' | t }}</dt><dd class="m-0 text-sm font-bold text-navy">{{ show(found.highest) }}</dd></div>
          <div><dt class="text-xs text-slate-600">{{ 'Lowest average' | t }}</dt><dd class="m-0 text-sm font-bold text-navy">{{ show(found.lowest) }}</dd></div>
          <div><dt class="text-xs text-slate-600">{{ 'Reached the pass mark' | t }}</dt><dd class="m-0 text-sm font-bold text-navy">{{ '{count} of {total}' | t: { count: found.passed, total: found.ranked } }}</dd></div>
        </dl>
        @if (!closed() && found.missing) {
          <section class="card mt-3 p-3 sm:max-w-2xl sm:p-4" data-testid="results-missing">
            <h2 class="text-navy">{{ 'Marks still missing: {count}' | t: { count: found.missing } }}</h2>
            <ul class="lines !mt-1 text-sm">
              @for (subject of found.subjects; track subject.id) {
                @if (subject.missing) {
                  <li><a class="flex min-h-9 items-center justify-between gap-3 hover:text-brand" [routerLink]="[educore.base(), 'marks']" [queryParams]="{ class: classId(), term: termId(), subject: subject.id }"><span>{{ educore.name(subject) }}</span><span class="inline-flex items-center font-semibold">{{ subject.missing }}<mat-icon class="text-slate-400" aria-hidden="true">chevron_right</mat-icon></span></a></li>
                }
              }
            </ul>
          </section>
        }
        <ul class="card lines !mt-3 overflow-hidden" data-testid="results-list">
          @for (pupil of found.pupils; track pupil.id) {
            <li>
              <button type="button" class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50 sm:px-4" (click)="open.set(open() === pupil.id ? '' : pupil.id)" [attr.aria-expanded]="open() === pupil.id" data-testid="results-row">
                <span class="w-7 shrink-0 text-center text-sm font-bold text-navy">{{ pupil.rank || '–' }}</span>
                <span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-navy" translate="no">{{ pupil.name }}</span>
                  @if (pupil.missing) { <span class="block text-xs font-semibold text-amber-800">{{ (closed() ? 'Marks that were missing: {count}' : 'Not final, marks missing: {count}') | t: { count: pupil.missing } }}</span> }
                </span>
                <span class="shrink-0 text-right text-sm"><strong [class]="pupil.average !== null && pupil.average < pass() ? 'text-red-700' : 'text-navy'">{{ show(pupil.average) }}</strong>@if (word(pupil.average); as text) { <span class="block text-xs text-slate-600">{{ text }}</span> }</span>
                <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">{{ open() === pupil.id ? 'expand_less' : 'expand_more' }}</mat-icon>
              </button>
              @if (open() === pupil.id) {
                <table class="w-full border-t border-slate-200 bg-slate-50 text-sm" data-testid="results-subjects">
                  <thead><tr class="text-xs text-slate-600"><th class="px-3 py-1.5 text-left font-semibold sm:px-4">{{ 'School subject' | t }}</th><th class="px-2 py-1.5 text-right font-semibold">{{ 'Coefficient' | t }}</th><th class="px-2 py-1.5 text-right font-semibold">{{ 'Average' | t }}</th><th class="px-3 py-1.5 text-right font-semibold sm:px-4">{{ 'Rank' | t }}</th></tr></thead>
                  <tbody>
                    @for (item of pupil.subjects; track item.id; let index = $index) {
                      <tr class="border-t border-slate-200"><td class="px-3 py-1.5 sm:px-4">{{ educore.name(found.subjects[index]) }}</td><td class="px-2 py-1.5 text-right">{{ educore.mark(found.subjects[index].coefficient) }}</td><td class="px-2 py-1.5 text-right font-semibold">{{ show(item.average) }}</td><td class="px-3 py-1.5 text-right sm:px-4">{{ item.rank || '–' }}</td></tr>
                    }
                  </tbody>
                </table>
              }
            </li>
          } @empty { <li class="p-4 text-sm">{{ 'No pupil in this class yet.' | t }}</li> }
        </ul>
        <section class="card mt-3 grid gap-3 p-3 sm:max-w-2xl sm:p-4">
          @if (closed()) {
            <p class="hint m-0">{{ 'To correct a mark, open the term again. The final results are then worked out anew when you close it.' | t }}</p>
            <label class="field">{{ 'Why it is opened again' | t }}<input [(ngModel)]="reason" maxlength="200" data-testid="reopen-reason" /></label>
            <button type="button" class="btn btn-risk justify-self-start" (click)="reopen()" [disabled]="busy()" data-testid="reopen">{{ 'Open the term again' | t }}</button>
          } @else {
            <p class="hint m-0">{{ 'Closing the term makes these results final. Nobody can change a mark of this class in this term until you open it again.' | t }}</p>
            @if (found.missing && found.ranked) {
              <label class="flex items-start gap-2 text-sm"><input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0" [(ngModel)]="anyway" data-testid="close-anyway" /><span>{{ 'Close although marks are missing. They will not count.' | t }}</span></label>
            }
            <button type="button" class="btn btn-main justify-self-start" (click)="close()" [disabled]="busy()" data-testid="close-term">{{ 'Close the term' | t }}</button>
          }
          @if (failed()) { <p class="error" role="alert" data-testid="close-error">{{ failed() }}</p> }
        </section>
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class ResultsComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** Why closing or opening again did not work: shown beside its button. */
  protected readonly failed = signal('');
  protected readonly results = signal<TermResults | null>(null);
  protected readonly closed = signal<ClosedResults | null>(null);
  protected readonly open = signal('');
  protected anyway = false;
  protected reason = '';

  protected readonly classId = computed(() => (this.educore.classes().find((item) => item.id === this.query()?.get('class')) ?? this.educore.classes()[0])?.id ?? '');
  protected readonly termId = computed(() => currentTerm(this.educore.year()?.terms ?? [], schoolDay(), this.query()?.get('term'))?.id ?? '');
  /** A closed term keeps the scale of its day. */
  private readonly scale = computed(() => this.closed()?.scale ?? this.educore.school()?.scale ?? null);
  protected readonly pass = computed(() => this.scale()?.pass ?? 0);

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const place = [this.classId(), this.termId()] as const;
      untracked(() => void this.load(...place));
    });
  }

  protected show(average: number | null): string {
    return average === null ? '–' : this.educore.average(average);
  }
  /** The letter and the word of the average, as the school set them. */
  protected word(average: number | null): string {
    const scale = this.scale();
    const band: Band | null = scale && average !== null ? bandOf(scale, average) : null;
    return band ? [band.letter, this.educore.name(band)].filter(Boolean).join(' · ') : '';
  }
  protected choose(queryParams: Record<string, string>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }

  private async load(classId: string, termId: string): Promise<void> {
    this.error.set('');
    this.failed.set('');
    this.open.set('');
    this.anyway = false;
    this.reason = '';
    if (!classId || !termId || !this.educore.may('results')) return this.loading.set(false);
    this.loading.set(true);
    const current = () => classId === this.classId() && termId === this.termId();
    try {
      const kept = (await this.educore.closedTerms(classId)).has(termId) ? await this.educore.closedResults(classId, termId) : null;
      const results = kept ?? (await this.workOut(classId, termId));
      if (!current()) return;
      this.closed.set(kept);
      this.results.set(results);
    } catch (error) {
      if (!current()) return;
      this.results.set(null);
      this.error.set(this.educore.explain(error));
    } finally {
      if (current()) this.loading.set(false);
    }
  }

  private async workOut(classId: string, termId: string): Promise<TermResults> {
    const [group, pupils, marks] = await Promise.all([this.educore.classById(classId), this.educore.pupilsOf(classId), this.educore.marksOfTerm(classId, termId), this.educore.loadSubjects()]);
    const names = new Map(this.educore.subjects().map((item) => [item.id, item]));
    const school = this.educore.school();
    return termResults({
      pupils: pupils.map((item) => ({ id: item.id, number: item.number, name: fullName(item) })),
      subjects: (group?.subjects ?? []).map((item) => ({ id: item.subjectId, en: names.get(item.subjectId)?.en ?? '', fr: names.get(item.subjectId)?.fr ?? '', coefficient: item.coefficient })),
      parts: school?.markParts ?? [], marks, pass: school?.scale.pass ?? 0,
    });
  }

  private async run(op: string, data: Record<string, unknown>): Promise<void> {
    if (this.busy()) return;
    const place = [this.classId(), this.termId()] as const;
    this.busy.set(true);
    this.failed.set('');
    try {
      await this.educore.call(op, { classId: place[0], termId: place[1], ...data });
      if (place[0] === this.classId() && place[1] === this.termId()) await this.load(...place);
    } catch (error) {
      this.failed.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
  protected close(): Promise<void> {
    return this.run('closeTerm', { anyway: this.anyway });
  }
  protected reopen(): Promise<void> {
    return this.run('reopenTerm', { reason: this.reason });
  }
}
