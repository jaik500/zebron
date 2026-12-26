import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LIMITS, Term, Year, startingYear } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** The school years, their terms, and which one is the current one. */
@Component({
  selector: 'app-year-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
    <ul class="card lines mb-4" data-testid="years">
      @for (year of educore.years(); track year.id) {
        <li class="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
          <span class="min-w-0 flex-1"><span class="font-bold" translate="no">{{ year.name }}</span> <span class="block text-xs text-slate-500">{{ day(year.startsOn) }} – {{ day(year.endsOn) }}</span></span>
          @if (year.id === educore.school()?.currentYearId) { <span class="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{{ 'Current year' | t }}</span> }
          @else { <button type="button" class="btn" (click)="use(year)" [disabled]="busy()">{{ (sure() === year.id ? 'Press again to change the year' : 'Make it the current year') | t }}</button> }
          <button type="button" class="btn" (click)="edit(year)">{{ 'Change' | t }}</button>
        </li>
      }
    </ul>
    <p class="hint mb-4 mt-0">{{ 'Changing the current year changes the classes everybody sees. Pupils stay in their old class until you move them.' | t }}</p>
    @if (form(); as year) {
      <form class="card grid gap-4 p-4 sm:p-5" (ngSubmit)="save()" data-testid="year-form">
        <h2 class="text-navy">{{ (yearId ? 'Change the school year' : 'New school year') | t }}</h2>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label class="field col-span-2 sm:col-span-1">{{ 'Name' | t }}<input name="name" [(ngModel)]="year.name" maxlength="40" /></label>
          <label class="field">{{ 'First day' | t }}<input name="from" type="date" [(ngModel)]="year.startsOn" /></label>
          <label class="field">{{ 'Last day' | t }}<input name="to" type="date" [(ngModel)]="year.endsOn" /></label>
        </div>
        @for (term of year.terms; track $index) {
          <fieldset class="m-0 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-4">
            <legend class="px-1 text-xs font-semibold text-slate-600">{{ 'Term {number}' | t: { number: $index + 1 } }}</legend>
            <label class="field">{{ 'Name in French' | t }}<input [name]="'fr' + $index" [(ngModel)]="term.fr" maxlength="60" lang="fr" /></label>
            <label class="field">{{ 'Name in English' | t }}<input [name]="'en' + $index" [(ngModel)]="term.en" maxlength="60" lang="en" /></label>
            <label class="field">{{ 'First day' | t }}<input [name]="'from' + $index" type="date" [(ngModel)]="term.startsOn" /></label>
            <label class="field">{{ 'Last day' | t }}<input [name]="'to' + $index" type="date" [(ngModel)]="term.endsOn" /></label>
            @if (year.terms.length > 1) { <button type="button" class="col-span-2 justify-self-start text-sm font-semibold text-red-700 hover:underline sm:col-span-4" (click)="year.terms.splice($index, 1)">{{ 'Remove this term' | t }}</button> }
          </fieldset>
        }
        <div class="flex flex-wrap gap-2">
          <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="year-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
          @if (year.terms.length < limits.terms) { <button type="button" class="btn" (click)="addTerm(year.terms)"><mat-icon>add</mat-icon>{{ 'Add a term' | t }}</button> }
          <button type="button" class="btn" (click)="form.set(null)">{{ 'Cancel' | t }}</button>
        </div>
      </form>
    } @else {
      <button type="button" class="btn btn-main" (click)="add()" data-testid="year-add"><mat-icon>add</mat-icon>{{ 'New school year' | t }}</button>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class YearSettingsComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  protected readonly limits = LIMITS;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly sure = signal('');
  protected readonly form = signal<Omit<Year, 'id'> | null>(null);
  protected yearId = '';

  protected day(date: string): string {
    return new Date(`${date}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB');
  }
  protected edit(year: Year): void {
    this.yearId = year.id;
    this.form.set({ name: year.name, startsOn: year.startsOn, endsOn: year.endsOn, terms: year.terms.map((term) => ({ ...term })) });
  }
  /** Proposes the year after the last one. */
  protected add(): void {
    this.yearId = '';
    const last = this.educore.years()[0];
    this.form.set(startingYear(last ? new Date(`${last.endsOn.slice(0, 4)}-09-01T12:00:00`) : new Date()));
  }
  protected addTerm(terms: Term[]): void {
    terms.push({ id: '', en: '', fr: '', startsOn: '', endsOn: '' });
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      await this.educore.refresh();
      this.form.set(null);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
      this.sure.set('');
    }
  }
  protected save(): Promise<void> {
    return this.run(() => this.educore.call('saveYear', { ...(this.yearId ? { yearId: this.yearId } : {}), year: this.form() }));
  }
  protected use(year: Year): Promise<void> | void {
    if (this.sure() !== year.id) return this.sure.set(year.id);
    return this.run(() => this.educore.call('setYear', { yearId: year.id }));
  }
}
