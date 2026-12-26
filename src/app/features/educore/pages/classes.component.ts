import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SchoolClass } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** The classes of a school year. A new one starts with the active subjects and their usual coefficients. */
@Component({
  selector: 'app-educore-classes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (educore.office() && educore.years().length > 1) {
      <label class="field mb-3 w-full sm:w-52">{{ 'School year' | t }}
        <select [ngModel]="yearId()" (ngModelChange)="show($event)" data-testid="classes-year">
          @for (year of educore.years(); track year.id) { <option [value]="year.id">{{ year.name }}</option> }
        </select>
      </label>
    }
    @if (educore.may('settings')) {
      <form class="card mb-4 flex flex-wrap items-end gap-3 p-4" (ngSubmit)="add()" data-testid="class-add">
        <label class="field min-w-0 flex-1">{{ 'New class' | t }}<input name="name" [(ngModel)]="name" maxlength="60" [placeholder]="'For example 6e A or Form 1' | t" autocomplete="off" data-testid="class-name" /></label>
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="class-save"><mat-icon>add</mat-icon>{{ 'Add' | t }}</button>
        <p class="hint m-0 w-full">{{ 'The class starts with the subjects of the school. Open it to change them.' | t }}</p>
      </form>
    }
    @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
    @if (loading()) {
      <div class="h-24 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (classes().length) {
      <ul class="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3" data-testid="classes-list">
        @for (item of classes(); track item.id) {
          <li>
            <a class="card flex items-center gap-3 p-4 hover:bg-slate-50" [routerLink]="[educore.base(), 'classes', item.id]" data-testid="class-row">
              <span class="min-w-0 flex-1"><span class="block truncate text-base font-bold text-navy" translate="no">{{ item.name }}</span>
                <span class="text-sm text-slate-600">{{ 'Pupils: {count}' | t: { count: item.pupilCount } }} · {{ 'Subjects: {count}' | t: { count: item.subjects.length } }}</span></span>
              <mat-icon class="text-slate-400" aria-hidden="true">chevron_right</mat-icon>
            </a>
          </li>
        }
      </ul>
    } @else {
      <p class="card m-0 p-6 text-sm text-slate-600">{{ (educore.office() ? 'No class in this school year yet.' : 'No class has been given to you in this school year. Ask the head to add your classes, under Settings, People.') | t }}</p>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class ClassesComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  protected readonly yearId = signal(this.educore.school()?.currentYearId ?? '');
  private readonly other = signal<SchoolClass[]>([]);
  protected readonly classes = computed(() => (this.yearId() === this.educore.school()?.currentYearId ? this.educore.classes() : this.other()));
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected name = '';

  protected async show(yearId: string): Promise<void> {
    this.yearId.set(yearId);
    this.other.set([]);
    if (yearId === this.educore.school()?.currentYearId) return;
    this.loading.set(true);
    try {
      const classes = await this.educore.classesOf(yearId);
      if (yearId === this.yearId()) this.other.set(classes);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async add(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.educore.loadSubjects();
      const subjects = this.educore.subjects().filter((subject) => subject.active).slice(0, 30).map((subject) => ({ subjectId: subject.id, coefficient: subject.coefficient }));
      const { classId } = await this.educore.call<{ classId: string }>('saveClass', { yearId: this.yearId(), class: { name: this.name, subjects } });
      await this.educore.loadClasses();
      await this.router.navigate([this.educore.base(), 'classes', classId]);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
