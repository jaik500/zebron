import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LIMITS, MARK_NAMES, pairedNames } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

interface Row { id: string; en: string; fr: string; weight: number | null }

/** What the average of a subject is made of in a term: tests, an exam, sequences, and how much each counts. */
@Component({
  selector: 'app-parts-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    <form class="card mt-4 grid gap-3 p-4 sm:p-5" (ngSubmit)="save()" data-testid="parts-form">
      <div><h2 class="text-navy">{{ 'Marks of a term' | t }}</h2><p class="hint m-0">{{ 'The marks a teacher enters for each pupil in each subject, and how much each counts. For example: Tests 30 and Exam 70, or two sequences that count 1 each.' | t }}</p></div>
      @for (row of rows; track row) {
        <div class="grid grid-cols-[1fr_6rem_auto] items-end gap-2 sm:max-w-xl" data-testid="part">
          <label class="field">{{ 'Name' | t }}<input [name]="'name' + $index" [(ngModel)]="row[language]" maxlength="40" list="mark-names" autocomplete="off" data-testid="part-name" /></label>
          <label class="field">{{ 'Counts for' | t }}<input [name]="'weight' + $index" type="number" min="0.25" max="100" step="any" inputmode="decimal" [(ngModel)]="row.weight" data-testid="part-weight" /></label>
          <button type="button" class="mb-1 rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-40" (click)="rows.splice($index, 1)" [disabled]="rows.length === 1" [attr.aria-label]="'Remove this line' | t"><mat-icon>delete</mat-icon></button>
        </div>
      }
      <datalist id="mark-names">@for (item of names; track item.en) { <option [value]="item[language]"></option> }</datalist>
      <p class="hint m-0">{{ 'A change here changes the averages of every term that is still open. Closed terms keep their results. When you remove a line, its marks no longer count.' | t }}</p>
      @if (error()) { <p class="error m-0" role="alert">{{ error() }}</p> }
      @if (saved()) { <p class="m-0 text-sm font-semibold text-emerald-700" role="status">{{ 'Saved.' | t }}</p> }
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="parts-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        @if (rows.length < max) { <button type="button" class="btn" (click)="rows.push({ id: '', en: '', fr: '', weight: null })" data-testid="part-add"><mat-icon>add</mat-icon>{{ 'Add a line' | t }}</button> }
      </div>
    </form>
  `,
  styles: [EDUCORE_STYLES],
})
export class PartsSettingsComponent {
  private readonly educore = inject(EducoreService);
  protected readonly language = inject(I18nService).language() === 'fr' ? ('fr' as const) : ('en' as const);
  protected readonly names = MARK_NAMES;
  protected readonly max = LIMITS.markParts;
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected rows: Row[] = this.current();

  private current(): Row[] {
    return (this.educore.school()?.markParts ?? []).map((part) => ({ ...part }));
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      const before = new Map(this.educore.school()?.markParts.map((part) => [part.id, part]));
      await this.educore.call('saveParts', { parts: this.rows.map((row) => ({ ...row, ...pairedNames(MARK_NAMES, row[this.language], this.language, before.get(row.id)) })) });
      await this.educore.refresh();
      this.rows = this.current();
      this.saved.set(true);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
