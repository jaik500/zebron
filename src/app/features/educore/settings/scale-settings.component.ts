import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LIMITS, Scale } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** How the school marks: out of how much, the pass mark, and the letter and word of each range. */
@Component({
  selector: 'app-scale-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    <form class="card grid gap-4 p-4 sm:p-5" (ngSubmit)="save()" data-testid="scale-form">
      <div><h2 class="text-navy">{{ 'Marking scale' | t }}</h2><p class="hint m-0">{{ 'Marks and report cards come later. They will use this scale.' | t }}</p></div>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label class="field col-span-2 sm:col-span-1">{{ 'Results are shown as' | t }}
          <select name="kind" [(ngModel)]="scale.kind"><option value="numbers">{{ 'Numbers' | t }}</option><option value="letters">{{ 'Letters' | t }}</option></select>
        </label>
        <label class="field">{{ 'Highest mark' | t }}<input name="max" type="number" min="1" max="1000" step="any" inputmode="decimal" [(ngModel)]="scale.max" data-testid="scale-max" /></label>
        <label class="field">{{ 'Pass mark' | t }}<input name="pass" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="scale.pass" /></label>
      </div>
      @for (band of scale.bands; track band) {
        <div class="grid grid-cols-[1fr_1fr_auto] items-end gap-2 border-t border-slate-200 pt-3 sm:grid-cols-[6rem_6rem_1fr_1fr_auto]">
          <label class="field">{{ 'Starting at' | t }}<input [name]="'from' + $index" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="band.from" /></label>
          <label class="field">{{ 'Letter' | t }}<input [name]="'letter' + $index" [(ngModel)]="band.letter" maxlength="4" /></label>
          <button type="button" class="mb-1 rounded-md p-1 text-slate-500 hover:bg-slate-100 sm:order-last" (click)="scale.bands.splice($index, 1)" [attr.aria-label]="'Remove this line' | t"><mat-icon>delete</mat-icon></button>
          <label class="field col-span-3 sm:col-span-1">{{ 'Word in French' | t }}<input [name]="'fr' + $index" [(ngModel)]="band.fr" maxlength="60" lang="fr" /></label>
          <label class="field col-span-3 sm:col-span-1">{{ 'Word in English' | t }}<input [name]="'en' + $index" [(ngModel)]="band.en" maxlength="60" lang="en" /></label>
        </div>
      }
      @if (error()) { <p class="error m-0" role="alert">{{ error() }}</p> }
      @if (saved()) { <p class="m-0 text-sm font-semibold text-emerald-700" role="status">{{ 'Saved.' | t }}</p> }
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="scale-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        @if (scale.bands.length < limits.bands) { <button type="button" class="btn" (click)="add()"><mat-icon>add</mat-icon>{{ 'Add a line' | t }}</button> }
      </div>
    </form>
  `,
  styles: [EDUCORE_STYLES],
})
export class ScaleSettingsComponent {
  private readonly educore = inject(EducoreService);
  protected readonly limits = LIMITS;
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected scale: Scale = structuredClone(this.educore.school()?.scale ?? { kind: 'numbers', max: 20, pass: 10, bands: [] });

  protected add(): void {
    this.scale.bands.push({ from: null, letter: '', en: '', fr: '' });
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      await this.educore.call('saveScale', { scale: this.scale });
      await this.educore.refresh();
      this.scale = structuredClone(this.educore.school()?.scale ?? this.scale);
      this.saved.set(true);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
