import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Subject } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** The subjects of the school, with the coefficient a new class starts with. */
@Component({
  selector: 'app-subject-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
    <form class="card mb-4 grid grid-cols-2 items-end gap-3 p-4 sm:grid-cols-4 sm:p-5" (ngSubmit)="save()" data-testid="subject-form">
      <h2 class="col-span-2 text-navy sm:col-span-4">{{ (subjectId() ? 'Change the subject' : 'New subject') | t }}</h2>
      <label class="field">{{ 'Name in French' | t }}<input name="fr" [(ngModel)]="form.fr" maxlength="80" lang="fr" /></label>
      <label class="field">{{ 'Name in English' | t }}<input name="en" [(ngModel)]="form.en" maxlength="80" lang="en" /></label>
      <label class="field">{{ 'Usual coefficient' | t }}<input name="coefficient" type="number" min="0.25" max="50" step="0.25" inputmode="decimal" [(ngModel)]="form.coefficient" /></label>
      <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="active" [(ngModel)]="form.active" />{{ 'Still taught' | t }}</label>
      <p class="hint col-span-2 m-0 sm:col-span-4">{{ 'One name is enough. New classes start with this coefficient; classes that exist keep theirs.' | t }}</p>
      <div class="col-span-2 flex gap-2 sm:col-span-4">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="subject-save">{{ (busy() ? 'Saving…' : subjectId() ? 'Save' : 'Add') | t }}</button>
        @if (subjectId()) { <button type="button" class="btn" (click)="clear()">{{ 'Cancel' | t }}</button> }
      </div>
    </form>
    <ul class="card lines" data-testid="subjects">
      @for (subject of educore.subjects(); track subject.id) {
        <li class="flex items-center gap-3 px-4 py-2 text-sm">
          <span class="min-w-0 flex-1 font-semibold">{{ educore.name(subject) }} @if (!subject.active) { <span class="text-xs font-normal text-slate-500">{{ 'No longer taught' | t }}</span> }</span>
          <span class="text-slate-600">{{ 'Coefficient {value}' | t: { value: subject.coefficient } }}</span>
          <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="edit(subject)" [attr.aria-label]="'Change {name}' | t: { name: educore.name(subject) }"><mat-icon>edit</mat-icon></button>
        </li>
      } @empty { <li class="px-4 py-3 text-sm text-slate-600">{{ 'No subject yet.' | t }}</li> }
    </ul>
  `,
  styles: [EDUCORE_STYLES],
})
export class SubjectSettingsComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly subjectId = signal('');
  protected form: { en: string; fr: string; coefficient: number | null; active: boolean } = { en: '', fr: '', coefficient: 1, active: true };

  constructor() {
    this.educore.loadSubjects().catch((error) => this.error.set(this.educore.explain(error)));
  }

  protected edit(subject: Subject): void {
    this.subjectId.set(subject.id);
    this.form = { en: subject.en, fr: subject.fr, coefficient: subject.coefficient, active: subject.active };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  protected clear(): void {
    this.subjectId.set('');
    this.form = { en: '', fr: '', coefficient: 1, active: true };
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.educore.call('saveSubject', { ...(this.subjectId() ? { subjectId: this.subjectId() } : {}), subject: this.form });
      await this.educore.loadSubjects(true);
      this.clear();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
