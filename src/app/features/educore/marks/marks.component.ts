import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LIMITS, Pupil, currentTerm, fullName, readMark, schoolDay } from '../educore-model';
import { ABSENT, Mark, PupilMarks, subjectAverage } from '../educore-results';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { MarksNavComponent } from './marks-nav.component';

/** The marks of a class in one subject and one term. Only what changed is saved, so two people never undo each other's work. */
@Component({
  selector: 'app-educore-marks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, MarksNavComponent],
  template: `
    @if (!educore.may('marks')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-marks-nav />
      <div class="grid grid-cols-2 gap-2 sm:max-w-3xl sm:grid-cols-3 sm:gap-3">
        <label class="field">{{ 'Class' | t }}
          <select #classes (change)="choose('class', classes, classId())" data-testid="marks-class">@for (item of educore.classes(); track item.id) { <option [value]="item.id" [selected]="item.id === classId()">{{ item.name }}</option> }</select>
        </label>
        <label class="field">{{ 'Term' | t }}
          <select #terms (change)="choose('term', terms, termId())" data-testid="marks-term">@for (item of educore.year()?.terms ?? []; track item.id) { <option [value]="item.id" [selected]="item.id === termId()">{{ educore.name(item) }}</option> }</select>
        </label>
        <label class="field col-span-2 sm:col-span-1">{{ 'School subject' | t }}
          <select #subjectList (change)="choose('subject', subjectList, subjectId())" data-testid="marks-subject">@for (item of subjects(); track item.id) { <option [value]="item.id" [selected]="item.id === subjectId()">{{ educore.name(item) }}</option> }</select>
        </label>
      </div>
      @if (error()) { <p class="error !mt-3" role="alert" data-testid="marks-error">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!educore.classes().length) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No class yet.' | t }}</p>
      } @else if (!subjectId()) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No subject yet.' | t }}</p>
      } @else if (shown()) {
        @if (closed()) { <p class="m-0 mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="marks-closed">{{ 'This term is closed for this class. The head can open it again.' | t }}</p> }
        @else { <p class="hint m-0 mt-3">{{ 'Marks out of {max}. Leave a mark empty when it is still missing; type 0 for a zero. Press Abs. when the pupil was absent with a good reason: it does not count.' | t: { max: max() } }}</p> }
        @if (pupils().length) { <label class="mt-2 inline-flex items-center gap-2 text-sm"><input type="checkbox" class="h-4 w-4" [checked]="withRemarks()" (change)="withRemarks.set(!withRemarks())" data-testid="remarks-show" />{{ 'Show the remarks for the report cards' | t }}</label> }
        <ul class="card lines !mt-2 overflow-hidden" data-testid="marks-list">
          @for (pupil of pupils(); track pupil.id; let row = $index) {
            <li class="grid gap-x-4 gap-y-1.5 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-4" data-testid="marks-row">
              <div class="flex items-baseline justify-between gap-3">
                <span class="min-w-0 text-sm font-semibold text-navy" translate="no">{{ fullName(pupil) }}</span>
                <span class="shrink-0 text-sm sm:w-28 sm:text-right" data-testid="marks-average">
                  @if (average(pupil.id); as value) { <span class="mr-1.5 text-xs text-slate-500">{{ 'Average' | t }}</span> <strong>{{ educore.average(value.average) }}</strong> }
                </span>
              </div>
              <div class="flex flex-wrap gap-2">
                @for (part of parts(); track part.id) {
                  @let key = pupil.id + '|' + part.id;
                  @let typed = cells()[key] ?? '';
                  <div class="flex items-end gap-1">
                    <label class="text-xs text-slate-600">{{ educore.name(part) }}
                      <input class="block h-9 w-[4.5rem] rounded-lg border bg-white px-2 text-right text-sm text-navy disabled:bg-slate-50" [class]="wrong(typed) ? 'border-red-500' : 'border-slate-300'" inputmode="decimal" autocomplete="off" maxlength="7"
                        [id]="'mark-' + part.id + '-' + row" [value]="typed === absent ? '' : typed" [placeholder]="typed === absent ? ('Abs.' | t) : ''" [disabled]="closed()" [attr.aria-invalid]="wrong(typed) || null"
                        [attr.aria-label]="educore.name(part) + ', ' + fullName(pupil)" (input)="type(key, $event)" (keydown.enter)="next(part.id, row, $event)" data-testid="mark" /></label>
                    <button type="button" class="h-9 rounded-lg border px-1.5 text-xs font-semibold disabled:opacity-60" [class]="typed === absent ? 'border-transparent bg-brand text-white' : 'border-slate-300 text-slate-600'" [disabled]="closed()"
                      [attr.aria-pressed]="typed === absent" [attr.aria-label]="'Absent' | t" [title]="'Absent' | t" (click)="set(key, typed === absent ? '' : absent)" data-testid="mark-absent">{{ 'Abs.' | t }}</button>
                  </div>
                }
              </div>
              @if (withRemarks()) {
                <input class="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-navy disabled:bg-slate-50 sm:col-span-2" autocomplete="off" [maxLength]="remarkLength" [value]="remarks()[pupil.id] ?? ''" [disabled]="closed()"
                  [placeholder]="'Remark' | t" [attr.aria-label]="('Remark' | t) + ', ' + fullName(pupil)" (input)="remark(pupil.id, $event)" data-testid="remark" />
              }
            </li>
          } @empty { <li class="p-4 text-sm">{{ 'No pupil in this class yet.' | t }}</li> }
        </ul>
        @if (!closed() && pupils().length) {
          <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white py-2 pl-3 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none">
            <button type="button" class="btn btn-main" (click)="save()" [disabled]="busy() || !unsaved() || bad() > 0" data-testid="marks-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <p class="m-0 min-w-0 flex-1 text-sm" role="status" data-testid="marks-status">
              @if (bad()) { <span class="text-red-700">{{ 'A mark goes from 0 to {max}, with two decimals at most.' | t: { max: max() } }}</span> }
              @else if (unsaved()) { {{ 'Not saved yet: {count}' | t: { count: unsaved() } }} }
              @else if (saved()) { <span class="font-semibold text-emerald-700">{{ 'Saved.' | t }}</span> }
              @else if (missing()) { {{ 'Marks still missing: {count}' | t: { count: missing() } }} }
              @else { {{ 'All the marks are in.' | t }} }
            </p>
          </div>
        }
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class MarksComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly fullName = fullName;
  protected readonly absent = ABSENT;

  protected readonly loading = signal(true);
  /** The marks on the screen are those of the class, term and subject chosen. */
  protected readonly shown = signal(false);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly closed = signal(false);
  protected readonly pupils = signal<Pupil[]>([]);
  private readonly stored = signal<Record<string, PupilMarks>>({});
  /** What each field holds, by "pupil|part". */
  protected readonly cells = signal<Partial<Record<string, string>>>({});

  /** Remarks are shown when asked for, or when there are some. */
  protected readonly withRemarks = signal(false);
  protected readonly remarkLength = LIMITS.remark;
  private readonly storedRemarks = signal<Record<string, string>>({});
  protected readonly remarks = signal<Record<string, string>>({});

  protected readonly parts = computed(() => this.educore.school()?.markParts ?? []);
  protected readonly max = computed(() => this.educore.school()?.scale.max ?? 20);
  private readonly group = computed(() => this.educore.classes().find((item) => item.id === this.query()?.get('class')) ?? this.educore.classes()[0]);
  protected readonly classId = computed(() => this.group()?.id ?? '');
  protected readonly termId = computed(() => currentTerm(this.educore.year()?.terms ?? [], schoolDay(), this.query()?.get('term'))?.id ?? '');
  protected readonly subjects = computed(() => {
    const own = this.educore.may('results') ? [] : (this.educore.teaching().find((item) => item.classId === this.classId())?.subjectIds ?? []);
    const taught = new Set(this.group()?.subjects.map((item) => item.subjectId));
    return this.educore.subjects().filter((item) => taught.has(item.id) && (!own.length || own.includes(item.id)));
  });
  protected readonly subjectId = computed(() => (this.subjects().find((item) => item.id === this.query()?.get('subject')) ?? this.subjects()[0])?.id ?? '');

  protected readonly changes = computed(() => this.pupils().flatMap((pupil) => this.parts().flatMap((part) => {
    const mark = readMark(this.cells()[`${pupil.id}|${part.id}`] ?? '', this.max());
    return mark === (this.stored()[pupil.id]?.[part.id] ?? null) ? [] : [{ pupilId: pupil.id, part: part.id, mark }];
  })));
  private readonly remarkChanges = computed(() => this.pupils().filter(({ id }) => (this.remarks()[id] ?? '').trim() !== (this.storedRemarks()[id] ?? '')).map(({ id }) => [id, this.remarks()[id].trim()] as const));
  protected readonly unsaved = computed(() => this.changes().length + this.remarkChanges().length);
  protected readonly bad = computed(() => this.changes().filter((item) => item.mark === undefined).length);
  protected readonly missing = computed(() => this.pupils().reduce((sum, pupil) => sum + this.parts().filter((part) => this.stored()[pupil.id]?.[part.id] === undefined).length, 0));
  private readonly averages = computed(() => new Map(this.pupils().map((pupil) => {
    const marks: PupilMarks = {};
    for (const part of this.parts()) {
      const mark = readMark(this.cells()[`${pupil.id}|${part.id}`] ?? '', this.max());
      if (mark !== null && mark !== undefined) marks[part.id] = mark;
    }
    return [pupil.id, subjectAverage(this.parts(), marks, this.closed())];
  })));

  constructor() {
    if (typeof window === 'undefined') return;
    void this.educore.loadSubjects().catch((error) => {
      this.error.set(this.educore.explain(error));
      this.loading.set(false);
    });
    effect(() => {
      const place = [this.classId(), this.termId(), this.subjectId()] as const;
      const ready = this.educore.subjects().length > 0;
      untracked(() => void (ready || !place[0] ? this.load(...place) : null));
    });
  }

  /** The average, once every mark is in. */
  protected average(pupilId: string): { average: number } | null {
    const found = this.averages().get(pupilId);
    return found && found.average !== null ? { average: found.average } : null;
  }
  protected wrong(typed: string): boolean {
    return readMark(typed, this.max()) === undefined;
  }

  private async load(classId: string, termId: string, subjectId: string): Promise<void> {
    this.error.set('');
    this.saved.set(false);
    this.shown.set(false);
    this.pupils.set([]);
    this.stored.set({});
    this.cells.set({});
    this.storedRemarks.set({});
    this.remarks.set({});
    if (!classId || !termId || !subjectId || !this.educore.may('marks')) return this.loading.set(false);
    this.loading.set(true);
    const current = () => classId === this.classId() && termId === this.termId() && subjectId === this.subjectId();
    try {
      const [pupils, { marks, remarks }, closed] = await Promise.all([this.educore.pupilsOf(classId), this.educore.marksOf(classId, termId, subjectId), this.educore.closedTerms(classId)]);
      if (!current()) return;
      this.pupils.set(pupils);
      this.closed.set(closed.has(termId));
      this.stored.set(marks);
      this.storedRemarks.set(remarks);
      this.remarks.set({ ...remarks });
      if (Object.keys(remarks).length) this.withRemarks.set(true);
      this.cells.set(Object.fromEntries(Object.entries(marks).flatMap(([pupilId, row]) => Object.entries(row).map(([part, mark]) => [`${pupilId}|${part}`, this.show(mark)]))));
      this.shown.set(true);
    } catch (error) {
      if (current()) this.error.set(this.educore.explain(error));
    } finally {
      if (current()) this.loading.set(false);
    }
  }

  private show(mark: Mark): string {
    return mark === ABSENT ? ABSENT : this.educore.mark(mark);
  }
  protected type(key: string, event: Event): void {
    this.set(key, (event.target as HTMLInputElement).value);
  }
  protected set(key: string, typed: string): void {
    this.saved.set(false);
    this.cells.update((cells) => ({ ...cells, [key]: typed }));
  }
  protected remark(pupilId: string, event: Event): void {
    this.saved.set(false);
    this.remarks.update((remarks) => ({ ...remarks, [pupilId]: (event.target as HTMLInputElement).value }));
  }
  /** Enter goes down the list, as on paper. */
  protected next(part: string, row: number, event: Event): void {
    event.preventDefault();
    const field = document.getElementById(`mark-${part}-${row + 1}`) as HTMLInputElement | null;
    field?.focus();
    field?.select();
  }

  protected choose(what: 'class' | 'term' | 'subject', list: HTMLSelectElement, before: string): void {
    if (!this.canLeave()) {
      list.value = before;
      return;
    }
    void this.router.navigate([], { queryParams: { [what]: list.value }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  /** Used by the route's canDeactivate, and before another class is shown. */
  canLeave(): boolean {
    return !this.unsaved() || confirm(this.i18n.t('Some marks are not saved. Leave without saving them?'));
  }
  @HostListener('window:beforeunload', ['$event'])
  protected warn(event: BeforeUnloadEvent): void {
    if (this.unsaved()) event.preventDefault();
  }

  protected async save(): Promise<void> {
    const changes = this.changes();
    const remarkChanges = this.remarkChanges();
    if (this.busy() || !this.unsaved() || this.bad()) return;
    const marks: Record<string, Record<string, Mark | null>> = {};
    for (const { pupilId, part, mark } of changes) (marks[pupilId] ??= {})[part] = mark ?? null;
    const place = [this.classId(), this.termId(), this.subjectId()].join();
    this.busy.set(true);
    this.error.set('');
    try {
      await this.educore.call('saveMarks', {
        classId: this.classId(), termId: this.termId(), subjectId: this.subjectId(),
        ...(changes.length ? { marks } : {}), ...(remarkChanges.length ? { remarks: Object.fromEntries(remarkChanges) } : {}),
      });
      if (place !== [this.classId(), this.termId(), this.subjectId()].join()) return;
      // What was typed while saving stays "not saved yet".
      this.stored.update((stored) => {
        const after = { ...stored };
        for (const { pupilId, part, mark } of changes) {
          const { [part]: _old, ...rest } = after[pupilId] ?? {};
          after[pupilId] = mark === null || mark === undefined ? rest : { ...rest, [part]: mark };
        }
        return after;
      });
      this.storedRemarks.update((stored) => ({ ...stored, ...Object.fromEntries(remarkChanges) }));
      this.saved.set(true);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
