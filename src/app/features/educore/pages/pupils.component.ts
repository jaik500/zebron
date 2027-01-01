import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { QueryDocumentSnapshot } from 'firebase/firestore';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Pupil, fullName, matches } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

const ALL = 'all';
const LEFT = 'left';

/** The pupils: a class at a time, the whole school, or those who left. A teacher sees their own classes. */
@Component({
  selector: 'app-educore-pupils',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (!educore.classes().length && !educore.office()) {
      <p class="card m-0 p-6 text-sm" data-testid="no-class">{{ 'No class has been given to you in this school year. Ask the head to add your classes, under Settings, People.' | t }}</p>
    } @else {
      <div class="flex flex-wrap items-end gap-2">
        <label class="field w-full sm:w-52">{{ 'Class' | t }}
          <select [ngModel]="view()" (ngModelChange)="show($event)" data-testid="pupils-class">
            @if (educore.office()) { <option [value]="all">{{ 'All classes' | t }}</option> }
            @for (item of educore.classes(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
            @if (educore.office()) { <option [value]="left">{{ 'Pupils who left' | t }}</option> }
          </select>
        </label>
        <label class="field min-w-0 flex-1">{{ 'Find a pupil' | t }}<input type="search" [ngModel]="search()" (ngModelChange)="find($event)" maxlength="60" [placeholder]="'Name or number' | t" data-testid="pupils-search" /></label>
        @if (educore.may('pupils') && educore.classes().length) {
          <div class="flex w-full flex-wrap gap-2 sm:w-auto">
            <a class="btn btn-main flex-1 whitespace-nowrap" [routerLink]="[educore.base(), 'pupil', 'new']" [queryParams]="classQuery()" data-testid="pupil-add"><mat-icon>person_add</mat-icon>{{ 'Add a pupil' | t }}</a>
            <a class="btn flex-1 whitespace-nowrap" [routerLink]="[educore.base(), 'import']" data-testid="pupils-import"><mat-icon>upload_file</mat-icon>{{ 'Import a list' | t }}</a>
            @if (educore.portals().parents || educore.portals().pupils) { <a class="btn flex-1 whitespace-nowrap" [routerLink]="[educore.base(), 'families']" data-testid="families"><mat-icon>family_restroom</mat-icon>{{ 'Links to confirm' | t }}</a> }
          </div>
        }
      </div>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
      @if (educore.office() && !educore.classes().length) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'Add a class first, then its pupils.' | t }} <a class="font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'classes']">{{ 'Classes' | t }}</a></p>
      }
      <p class="m-0 mb-2 mt-4 text-sm text-slate-600" role="status" data-testid="pupils-count">
        @if (loading()) { {{ 'Loading…' | t }} } @else if (last()) { {{ 'The first {count} pupils' | t: { count: shown().length } }} } @else { {{ 'Pupils: {count}' | t: { count: shown().length } }} }
      </p>
      @if (shown().length) {
        <ul class="card lines overflow-hidden" data-testid="pupils-list">
          @for (pupil of shown(); track pupil.id) {
            <li>
              <a class="flex min-h-12 items-center gap-3 px-4 py-2 hover:bg-slate-50" [routerLink]="[educore.base(), 'pupil', pupil.id]" data-testid="pupil-row">
                <span class="min-w-0 flex-1 text-sm"><span class="block truncate font-semibold" translate="no">{{ fullName(pupil) }}</span><span class="block text-xs text-slate-500" translate="no">{{ pupil.number }}</span></span>
                @if (pupil.status === 'left') { <span class="text-xs text-slate-500">{{ 'Left' | t }}</span> } @else { <span class="shrink-0 text-xs text-slate-600" translate="no">{{ educore.className(pupil) }}</span> }
                <mat-icon class="!h-5 !w-5 !text-[20px] text-slate-400" aria-hidden="true">chevron_right</mat-icon>
              </a>
            </li>
          }
        </ul>
      } @else if (!loading() && !error()) {
        <p class="card m-0 p-6 text-sm text-slate-600">{{ (search() ? 'No pupil matches.' : 'No pupil here yet.') | t }}</p>
      }
      @if (last()) { <button type="button" class="btn mt-3" (click)="load(true)" [disabled]="loading()">{{ 'Show more' | t }}</button> }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PupilsComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly fullName = fullName;
  protected readonly all = ALL;
  protected readonly left = LEFT;
  protected readonly view = signal('');
  protected readonly search = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  private readonly pupils = signal<Pupil[]>([]);
  private turn = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  private readonly oneClass = computed(() => this.view() !== ALL && this.view() !== LEFT);
  /** A class is read whole and searched here; the school is searched by the database. */
  protected readonly shown = computed(() => (this.oneClass() ? this.pupils().filter((pupil) => matches(pupil, this.search())) : this.pupils()));
  protected readonly classQuery = computed(() => (this.oneClass() ? { class: this.view() } : {}));

  constructor() {
    const asked = inject(ActivatedRoute).snapshot.queryParamMap.get('class');
    const classes = this.educore.classes();
    this.view.set(classes.find((item) => item.id === asked)?.id ?? (this.educore.office() ? ALL : (classes[0]?.id ?? '')));
    if (this.view()) void this.load();
  }

  protected show(view: string): void {
    this.view.set(view);
    void this.load();
  }

  protected find(text: string): void {
    this.search.set(text);
    clearTimeout(this.timer);
    if (!this.oneClass()) this.timer = setTimeout(() => void this.load(), 350);
  }

  protected async load(more = false): Promise<void> {
    const turn = ++this.turn;
    this.loading.set(true);
    this.error.set('');
    if (!more) {
      this.pupils.set([]);
      this.last.set(null);
    }
    try {
      const view = this.view();
      const found = this.oneClass()
        ? { pupils: await this.educore.pupilsOf(view), last: null }
        : await this.educore.allPupils(view === LEFT ? 'left' : 'active', this.search(), this.last());
      if (turn !== this.turn) return;
      this.pupils.update((before) => (more ? [...before, ...found.pupils] : found.pupils));
      this.last.set(found.last);
    } catch (error) {
      if (turn === this.turn) this.error.set(this.educore.explain(error));
    } finally {
      if (turn === this.turn) this.loading.set(false);
    }
  }
}
