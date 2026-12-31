import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SchoolClass, StaffPerson } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** One class: its name, its subjects with their coefficients, and who teaches them. */
@Component({
  selector: 'app-educore-class',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[educore.base(), 'classes']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Classes' | t }}</a>
    @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="m-0 mt-3 text-sm font-semibold text-emerald-700" role="status">{{ 'Saved.' | t }}</p> }
    @if (loading()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (item(); as group) {
      <section class="card mt-3 grid gap-4 p-4 sm:p-5">
        <div class="flex flex-wrap items-center gap-3">
          <div class="min-w-0 flex-1"><h2 class="text-navy" translate="no" data-testid="class-title">{{ group.name }}</h2><p class="m-0 text-sm text-slate-600">{{ yearName() }} · {{ 'Pupils: {count}' | t: { count: group.pupilCount } }}</p></div>
          @if (current()) { <a class="btn" [routerLink]="[educore.base(), 'pupils']" [queryParams]="{ class: group.id }" data-testid="class-pupils"><mat-icon>groups</mat-icon>{{ 'See the pupils' | t }}</a> }
        </div>
        @if (may) { <label class="field max-w-xs">{{ 'Name of the class' | t }}<input [(ngModel)]="name" maxlength="60" /></label> }
        <div>
          <h2 class="text-navy">{{ 'Subjects and coefficients' | t }}</h2>
          <p class="hint m-0">{{ 'The coefficient says how much a subject counts in the average of the class.' | t }}</p>
        </div>
        <ul class="lines" data-testid="class-subjects">
          @for (line of lines(); track line.id) {
            <li class="flex min-h-12 items-center gap-3 py-1.5 text-sm">
              @if (may) {
                <label class="flex min-w-0 flex-1 items-center gap-2"><input type="checkbox" [(ngModel)]="line.taught" class="h-4 w-4 shrink-0" />
                  <span class="min-w-0">{{ line.name }}@if (teachers(line.id); as names) { <span class="block text-xs text-slate-500" translate="no">{{ names }}</span> }</span></label>
                @if (line.taught) { <input type="number" min="0.25" max="50" step="0.25" inputmode="decimal" [(ngModel)]="line.coefficient" class="h-9 w-20 rounded-lg border border-slate-300 bg-white px-2 text-right" [attr.aria-label]="'Coefficient of {name}' | t: { name: line.name }" /> }
              } @else if (line.taught) {
                <span class="flex-1">{{ line.name }}</span><span class="text-slate-600">{{ line.coefficient }}</span>
              }
            </li>
          } @empty { <li class="py-2 text-sm text-slate-600">{{ 'No subject yet.' | t }}</li> }
        </ul>
        @if (may) {
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-main" (click)="save()" [disabled]="busy()" data-testid="class-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            @if (!group.pupilCount) { <button type="button" class="btn btn-risk" (click)="remove()" [disabled]="busy()">{{ (sure() ? 'Press again to delete the class' : 'Delete the class') | t }}</button> }
          </div>
        }
      </section>
    } @else if (!error()) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'This class was not found, or is not one of yours.' | t }}</p>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class ClassComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly classId = inject(ActivatedRoute).snapshot.paramMap.get('classId') ?? '';
  protected readonly may = this.educore.may('settings');
  protected readonly item = signal<SchoolClass | null>(null);
  protected readonly lines = signal<{ id: string; name: string; taught: boolean; coefficient: number | null }[]>([]);
  private readonly staff = signal<StaffPerson[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly sure = signal(false);
  protected readonly error = signal('');
  protected name = '';
  protected readonly current = computed(() => this.item()?.yearId === this.educore.school()?.currentYearId);
  protected readonly yearName = computed(() => this.educore.years().find((year) => year.id === this.item()?.yearId)?.name ?? '');

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [item] = await Promise.all([this.educore.classById(this.classId), this.educore.loadSubjects(), this.may ? this.educore.staff().then((staff) => this.staff.set(staff)) : null]);
      this.item.set(item);
      this.name = item?.name ?? '';
      const taught = new Map(item?.subjects.map((subject) => [subject.subjectId, subject.coefficient]));
      this.lines.set(this.educore.subjects()
        .filter((subject) => taught.has(subject.id) || (this.may && subject.active))
        .map((subject) => ({ id: subject.id, name: this.educore.name(subject), taught: taught.has(subject.id), coefficient: taught.get(subject.id) ?? subject.coefficient })));
    } catch (error) {
      if ((error as { code?: string })?.code !== 'permission-denied') this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected teachers(subjectId: string): string {
    return this.staff().filter((person) => person.teaching.some((item) => item.classId === this.classId && (!item.subjectIds.length || item.subjectIds.includes(subjectId)))).map((person) => person.name).join(', ');
  }

  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      await work();
      await this.educore.loadClasses();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected save(): Promise<void> {
    return this.run(async () => {
      const subjects = this.lines().filter((line) => line.taught).map((line) => ({ subjectId: line.id, coefficient: line.coefficient }));
      await this.educore.call('saveClass', { classId: this.classId, yearId: this.item()?.yearId, class: { name: this.name, subjects } });
      await this.load();
      this.saved.set(true);
    });
  }

  protected remove(): Promise<void> | void {
    if (!this.sure()) return this.sure.set(true);
    return this.run(async () => {
      await this.educore.call('deleteClass', { classId: this.classId });
      await this.router.navigate([this.educore.base(), 'classes']);
    });
  }
}
